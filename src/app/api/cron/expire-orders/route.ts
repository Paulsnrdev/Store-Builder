import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { restoreStock } from "@/lib/inventory";
import { deactivateDedicatedVirtualAccount } from "@/lib/paystack";
import { sendEmail } from "@/lib/email";
import { customerOrderExpiredEmail } from "@/lib/email-templates";
import { getOrderEmailData } from "@/lib/order-email";

export const maxDuration = 60;

// Resend's default rate limit is 2 requests a second.
const SEND_PAUSE_MS = 600;

/**
 * Sweeps pooled bank-transfer orders whose 30-minute Dedicated Virtual Account window closed
 * unpaid: releases the stock reserved at checkout, deactivates the now-dead account and tells
 * the customer. Only DVA orders have `expiresAt` set, the seller's own static bank-transfer
 * flow doesn't use this field at all, so it's untouched by this sweep.
 *
 * Triggered by a scheduled GitHub Actions workflow (see .github/workflows/expire-orders.yml)
 * rather than Vercel's own cron, which doesn't support minute-level schedules on the Hobby
 * plan, a 30-minute window needs finer granularity than that.
 */
export async function GET(req: Request) {
  // Without the explicit check, an unset secret would make "Bearer undefined" a valid password.
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const due = await prisma.order.findMany({
    where: { status: "PENDING", expiresAt: { lt: new Date() } },
    include: { items: true },
  });

  const expired: string[] = [];
  for (const order of due) {
    try {
      const claimed = await prisma.$transaction(async (tx) => {
        // Conditional on PENDING so a payment the webhook confirmed since the query above wins.
        const { count } = await tx.order.updateMany({ where: { id: order.id, status: "PENDING" }, data: { status: "EXPIRED" } });
        if (count === 0) return false;
        await restoreStock(tx, order.items);
        return true;
      });
      if (!claimed) continue;
      expired.push(order.id);
      if (order.paystackDvaAccountId) await deactivateDedicatedVirtualAccount(order.paystackDvaAccountId);
    } catch (err) {
      console.error(`expire-orders: failed to expire order ${order.id}`, err);
    }
  }

  let emailed = 0;
  let attempted = false;
  for (const orderId of expired) {
    try {
      const data = await getOrderEmailData(orderId);
      if (!data?.customer.email) continue;
      if (attempted) await new Promise((resolve) => setTimeout(resolve, SEND_PAUSE_MS));
      attempted = true;
      const sent = await sendEmail({ to: data.customer.email, ...customerOrderExpiredEmail(data), replyTo: data.store.email });
      if (sent) emailed++;
    } catch (err) {
      console.error(`expire-orders: failed to email customer for order ${orderId}`, err);
    }
  }

  return NextResponse.json({ expired: expired.length, emailed });
}
