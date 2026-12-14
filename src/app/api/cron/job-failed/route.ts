import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail, supportInbox } from "@/lib/email";
import { scheduledJobFailedEmail } from "@/lib/email-templates";
import { checkRateLimit } from "@/lib/rate-limit";

// Only the fields the alert uses; QStash sends more.
const failureSchema = z.object({
  status: z.number().int().optional(),
  body: z.string().optional(),
  retried: z.number().int().optional(),
  url: z.string().url(),
});

const MAX_RESPONSE_CHARS = 500;

/**
 * QStash's failure callback for the /api/cron/* schedules: called once a scheduled call has
 * used up its retries. QStash forwards the same Bearer CRON_SECRET the jobs use (set with
 * Upstash-Failure-Callback-Forward-Authorization on each schedule).
 *
 * This can't report a full outage, since it runs on the same deployment as the jobs.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = failureSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid failure callback body." }, { status: 400 });
  }
  const failure = parsed.data;

  // "https://www.storehike.site/api/cron/expire-orders" -> "expire-orders"
  const job = new URL(failure.url).pathname.split("/").filter(Boolean).pop()?.replace(/[^a-z0-9-]/gi, "") || "unknown";

  // Always 200 from here on: an error status would make QStash retry this callback.
  if (!(await checkRateLimit("jobFailureAlert", job))) {
    return NextResponse.json({ alerted: false, reason: "An alert for this job was sent within the last hour." });
  }

  const to = supportInbox();
  if (to.length === 0) {
    console.error(`job-failed: ${job} failed but SUPPORT_FORWARD_TO is empty, so no alert was sent`);
    return NextResponse.json({ alerted: false, reason: "No alert inbox configured." });
  }

  const response = failure.body ? Buffer.from(failure.body, "base64").toString("utf8").slice(0, MAX_RESPONSE_CHARS) : "";

  const sent = await sendEmail({
    to,
    ...scheduledJobFailedEmail({
      job,
      url: failure.url,
      status: failure.status ?? null,
      attempts: (failure.retried ?? 0) + 1,
      response,
      // QStash calls this right after the last attempt fails.
      failedAt: new Date(),
    }),
  });
  return NextResponse.json({ alerted: sent });
}
