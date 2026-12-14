import { NextResponse } from "next/server";
import { sendDueSetupReminders } from "@/lib/setup-reminders";
import { expireLapsedSubscriptions } from "@/lib/subscription-expiry";

// Sends are spaced out for Resend's rate limit, so a full batch needs more than the default timeout.
export const maxDuration = 60;

/**
 * The daily seller-notice job: setup reminders, plus expiring subscriptions whose period ended
 * without a renewal. Called at 08:00 UTC by a QStash schedule, with .github/workflows/
 * setup-reminders.yml as a 10:00 backup; both tasks are safe to run twice in a day.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // One after the other (each paces its own sends for Resend's rate limit, together they'd exceed
  // it), but independent: one failing doesn't skip the other, and a non-200 lets QStash retry and alert.
  const result: Record<string, unknown> = {};
  let failed = false;
  for (const [name, task] of [
    ["reminders", sendDueSetupReminders],
    ["subscriptions", expireLapsedSubscriptions],
  ] as const) {
    try {
      result[name] = await task();
    } catch (err) {
      console.error(`daily job: ${name} failed`, err);
      result[name] = "failed";
      failed = true;
    }
  }

  return NextResponse.json(result, { status: failed ? 500 : 200 });
}
