import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { sellerSubscriptionExpiredEmail } from "@/lib/email-templates";
import { FREE_PLAN_SLUG } from "@/lib/plan-limits";

// A Paystack-billed plan renews when Paystack charges the card, which can land some hours after
// currentPeriodEnd. Waiting this long before calling it lapsed avoids telling a paying seller
// their plan ended just before the renewal comes through. Admin-granted plans have nothing to
// wait for. (Feature access still stops at currentPeriodEnd either way; see isSubscriptionEntitled.)
export const RENEWAL_GRACE_MS = 48 * 60 * 60 * 1000;

// Resend's default rate limit is 2 requests a second.
const SEND_PAUSE_MS = 600;

/** Paid subscriptions still marked live whose period is over (past the renewal grace, if Paystack bills them). */
export function lapsedSubscriptionsWhere(now: Date): Prisma.SubscriptionWhereInput {
  return {
    status: { in: ["ACTIVE", "TRIALING"] },
    // A Free plan row ending changes nothing for the store; don't tell them it "ended".
    plan: { slug: { not: FREE_PLAN_SLUG } },
    OR: [
      { paystackCustomerCode: null, currentPeriodEnd: { lt: now } },
      { paystackCustomerCode: { not: null }, currentPeriodEnd: { lt: new Date(now.getTime() - RENEWAL_GRACE_MS) } },
    ],
  };
}

/**
 * Marks ACTIVE/TRIALING subscriptions whose paid period ended without a renewal as PAST_DUE and
 * emails the seller once. Paystack's own failure event covers declined cards; this catches
 * everything that never produces one (card removed, charge never attempted, event lost,
 * admin-granted period over). Safe to run repeatedly: a subscription is only claimed once.
 */
export async function expireLapsedSubscriptions(now = new Date()): Promise<{ expired: number; emailed: number }> {
  const due = await prisma.subscription.findMany({ where: lapsedSubscriptionsWhere(now), include: { plan: true, store: true } });

  let expired = 0;
  let emailed = 0;
  let attempted = false;
  for (const subscription of due) {
    // Conditional on what was read, so a renewal that lands mid-sweep (which moves
    // currentPeriodEnd forward) wins instead of being overwritten.
    const { count } = await prisma.subscription.updateMany({
      where: { id: subscription.id, status: subscription.status, currentPeriodEnd: subscription.currentPeriodEnd },
      data: { status: "PAST_DUE" },
    });
    if (count === 0) continue;
    expired++;

    if (!subscription.store.email || !subscription.currentPeriodEnd) continue;
    try {
      if (attempted) await new Promise((resolve) => setTimeout(resolve, SEND_PAUSE_MS));
      attempted = true;
      const sent = await sendEmail({
        to: subscription.store.email,
        ...sellerSubscriptionExpiredEmail({
          storeName: subscription.store.name,
          planName: subscription.plan.name,
          endedOn: subscription.currentPeriodEnd,
          billed: subscription.paystackCustomerCode !== null,
        }),
      });
      if (sent) emailed++;
    } catch (err) {
      console.error(`expireLapsedSubscriptions: failed to email store ${subscription.storeId}`, err);
    }
  }

  return { expired, emailed };
}
