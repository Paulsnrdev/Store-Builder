import { NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/email-verification";

// The link in verification emails. A route rather than a page so the update
// happens once per request instead of during rendering, then the person lands
// on a plain result page.
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const status = await verifyEmailToken(token);
  return NextResponse.redirect(new URL(`/verify-email?status=${status}`, req.url));
}
