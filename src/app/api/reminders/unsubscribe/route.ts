import { NextResponse } from "next/server";
import { isValidStopToken, stopSetupReminders } from "@/lib/setup-reminders";

/**
 * Turns off setup reminders for one store. Two callers: mail clients' one-click
 * unsubscribe (RFC 8058, the List-Unsubscribe-Post header), and the confirm
 * button on /reminders/stop. POST only, because link scanners follow GET links
 * and would otherwise unsubscribe people who never asked.
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const storeId = url.searchParams.get("store") ?? "";
  const token = url.searchParams.get("token") ?? "";
  if (!storeId || !isValidStopToken(storeId, token)) {
    return NextResponse.json({ error: "Invalid unsubscribe link." }, { status: 400 });
  }

  await stopSetupReminders(storeId);

  const body = await req.text();
  if (body.includes("List-Unsubscribe=One-Click")) return NextResponse.json({ ok: true });

  // 303 so the browser follows with a GET to the confirmation page.
  return NextResponse.redirect(new URL(`/reminders/stop?${url.searchParams.toString()}&done=1`, req.url), 303);
}
