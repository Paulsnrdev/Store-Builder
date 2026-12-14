import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = process.env.RESEND_FROM_EMAIL || "StoreHike <onboarding@resend.dev>";

/** Returns whether the email was handed to Resend. Callers that don't need to react can ignore it. */
export async function sendEmail(params: {
  to: string | string[];
  subject: string;
  html: string;
  /** Plain-text alternative; every template in email-templates.ts provides one. */
  text?: string;
  replyTo?: string | null;
  headers?: Record<string, string>;
}): Promise<boolean> {
  if (!resend) return false;
  try {
    const { error } = await resend.emails.send({
      from: FROM,
      to: params.to,
      subject: params.subject,
      html: params.html,
      ...(params.text ? { text: params.text } : {}),
      ...(params.replyTo ? { replyTo: params.replyTo } : {}),
      ...(params.headers ? { headers: params.headers } : {}),
    });
    if (error) {
      console.error("Failed to send email:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Failed to send email:", err);
    return false;
  }
}

/** The team inboxes that support mail and contact-form messages go to (SUPPORT_FORWARD_TO, comma-separated). */
export function supportInbox(): string[] {
  return (process.env.SUPPORT_FORWARD_TO ?? "")
    .split(",")
    .map((address) => address.trim().toLowerCase())
    .filter(Boolean);
}
