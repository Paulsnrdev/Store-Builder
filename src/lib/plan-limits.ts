import type { Plan, Subscription } from "@/generated/prisma/client";

// Matches the "Free" tier's advertised product cap on the marketing pricing
// page (src/components/marketing/pricing-section.tsx). Stores with no
// Subscription row at all, the default for every new signup, fall back to
// this rather than needing a "Free" row in the Plan table.
export const FREE_PRODUCT_LIMIT = 10;

/**
 * Slug of the ₦0 Plan row. Every store is on Free unless it's entitled to a paid plan; nobody
 * subscribes to it (Paystack can't bill ₦0), it exists so Free shows up in the plan list.
 */
export const FREE_PLAN_SLUG = "free";

type SubscriptionWithPlan = (Subscription & { plan: Plan }) | null;

/** Whether a store currently has paid-plan access (vs. having lapsed back to Free). */
export function isSubscriptionEntitled(subscription: SubscriptionWithPlan): boolean {
  if (!subscription) return false;
  // ACTIVE/TRIALING still needs to respect currentPeriodEnd when it's set, otherwise an
  // admin-granted plan (no real Paystack subscription behind it to ever flip the status) stays
  // entitled forever past whatever period it was actually granted for. A real Paystack
  // subscription renews by pushing currentPeriodEnd forward on each successful charge, so this
  // doesn't affect the normal paying case except for a narrow window right at the renewal
  // boundary if a charge fires late.
  if (subscription.status === "ACTIVE" || subscription.status === "TRIALING") {
    return !subscription.currentPeriodEnd || subscription.currentPeriodEnd > new Date();
  }
  // Canceled but the paid-for period hasn't ended yet, standard grace period.
  if (subscription.status === "CANCELED" && subscription.currentPeriodEnd && subscription.currentPeriodEnd > new Date()) return true;
  return false;
}

/** null = unlimited. */
export function getProductLimit(subscription: SubscriptionWithPlan): number | null {
  if (!isSubscriptionEntitled(subscription)) return FREE_PRODUCT_LIMIT;
  return subscription!.plan.productLimit;
}
