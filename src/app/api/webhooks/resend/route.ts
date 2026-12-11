import { NextResponse } from "next/server";
import { Resend } from "resend";

/**
 * Inbound support mail. Resend receives mail sent to support@storehike.site and
 * posts an `email.received` event here; we forward the message to the team's
 * real inbox with Reply-To set to the customer, so hitting Reply answers them
 * directly instead of looping back into support@.
 */
export async function POST(req: Request) {
  const apiKey = process.env.RESEND_API_KEY;
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  const forwardTo = parseAddresses(process.env.SUPPORT_FORWARD_TO);
  if (!apiKey || !secret || forwardTo.length === 0) {
    // 503 so the failed delivery shows up (and is retried) in the Resend dashboard.
    return NextResponse.json({ error: "Support inbox is not configured." }, { status: 503 });
  }

  const resend = new Resend(apiKey);
  const payload = await req.text();

  let event;
  try {
    event = resend.webhooks.verify({
      payload,
      headers: {
        id: req.headers.get("svix-id") ?? "",
        timestamp: req.headers.get("svix-timestamp") ?? "",
        signature: req.headers.get("svix-signature") ?? "",
      },
      webhookSecret: secret,
    });
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  if (event.type !== "email.received") return NextResponse.json({ received: true });

  const from = process.env.RESEND_FROM_EMAIL || "StoreHike <onboarding@resend.dev>";
  // Skip mail sent from our own address so an auto-forward back to support@ can't loop.
  // Mail from the team's own inbox is still forwarded: that's how they test it.
  if (addressOf(event.data.from) === addressOf(from)) {
    console.info("Skipped inbound email sent from our own address:", event.data.email_id);
    return NextResponse.json({ received: true });
  }

  const { data: email, error } = await resend.emails.receiving.get(event.data.email_id);
  if (error || !email) {
    console.error("Failed to fetch inbound email:", error);
    return NextResponse.json({ error: "Could not fetch the received email." }, { status: 502 });
  }

  const attachments = email.attachments.length > 0 ? await listAttachments(resend, email.id) : [];
  const replyTo = email.reply_to?.length ? email.reply_to : [email.from];

  const { error: sendError } = await resend.emails.send(
    {
      from,
      to: forwardTo,
      replyTo,
      subject: `[Support] ${email.subject || "(no subject)"}`,
      html: forwardedHtml(email),
      text: `From: ${email.from}\nTo: ${email.to.join(", ")}\n\n${email.text ?? ""}`,
      attachments,
    },
    // Resend retries webhooks; the key stops a retry from forwarding the same email twice.
    { idempotencyKey: `support-forward/${email.id}` }
  );
  if (sendError) {
    console.error("Failed to forward support email:", sendError);
    return NextResponse.json({ error: "Could not forward the email." }, { status: 502 });
  }

  return NextResponse.json({ received: true });
}

async function listAttachments(resend: Resend, emailId: string) {
  const { data, error } = await resend.emails.receiving.attachments.list({ emailId });
  if (error || !data) {
    console.error("Failed to list inbound attachments:", error);
    return [];
  }
  return data.data.map((file) => ({
    filename: file.filename,
    path: file.download_url,
    contentType: file.content_type,
    ...(file.content_disposition === "inline" && file.content_id ? { contentId: file.content_id } : {}),
  }));
}

function forwardedHtml(email: { from: string; to: string[]; created_at: string; html: string | null; text: string | null }) {
  const body = email.html ?? `<pre style="white-space:pre-wrap;font:inherit">${escapeHtml(email.text ?? "")}</pre>`;
  return `
    <div style="font:13px/1.5 system-ui,sans-serif;color:#57534e;border-bottom:1px solid #e7e5dc;padding-bottom:12px;margin-bottom:16px">
      <strong style="color:#0d1f17">From:</strong> ${escapeHtml(email.from)}<br />
      <strong style="color:#0d1f17">To:</strong> ${escapeHtml(email.to.join(", "))}<br />
      <strong style="color:#0d1f17">Received:</strong> ${escapeHtml(new Date(email.created_at).toUTCString())}<br />
      Reply to this email to answer the sender directly.
    </div>
    ${body}`;
}

/** "Ada Obi <ada@example.com>" → "ada@example.com" */
function addressOf(value: string) {
  return (value.match(/<([^>]+)>/)?.[1] ?? value).trim().toLowerCase();
}

function parseAddresses(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((address) => address.trim().toLowerCase())
    .filter(Boolean);
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
