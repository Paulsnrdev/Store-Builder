import { NextResponse } from "next/server";
import { sendDueSetupReminders } from "@/lib/setup-reminders";

// Sends are spaced out for Resend's rate limit, so a full batch needs more than the default timeout.
export const maxDuration = 60;

/** Called once a day by .github/workflows/setup-reminders.yml. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await sendDueSetupReminders();
  return NextResponse.json(result);
}
