import { NextResponse } from "next/server";

/**
 * Throws on purpose, to check that crashes reach Sentry. Behind CRON_SECRET so nobody else can
 * fill the error quota:
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://www.storehike.site/api/cron/sentry-test
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  throw new Error(`Sentry test error, triggered at ${new Date().toISOString()}`);
}
