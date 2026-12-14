import { describe, expect, it } from "vitest";
import { lapsedSubscriptionsWhere, RENEWAL_GRACE_MS } from "@/lib/subscription-expiry";
import { sellerSubscriptionExpiredEmail } from "@/lib/email-templates";

describe("which subscriptions have lapsed", () => {
  const now = new Date("2026-12-14T08:00:00Z");
  const where = lapsedSubscriptionsWhere(now);
  const [granted, billed] = where.OR as { paystackCustomerCode: unknown; currentPeriodEnd: { lt: Date } }[];

  it("only looks at plans still marked live, never the Free plan", () => {
    expect(where.status).toEqual({ in: ["ACTIVE", "TRIALING"] });
    expect(where.plan).toEqual({ slug: { not: "free" } });
  });

  it("expires admin-granted plans as soon as their period ends", () => {
    expect(granted.paystackCustomerCode).toBeNull();
    expect(granted.currentPeriodEnd.lt).toEqual(now);
  });

  it("gives Paystack-billed plans a grace period for a late renewal charge", () => {
    expect(billed.paystackCustomerCode).toEqual({ not: null });
    expect(now.getTime() - billed.currentPeriodEnd.lt.getTime()).toBe(RENEWAL_GRACE_MS);
  });
});

describe("plan ended email", () => {
  const base = { storeName: "Ada & Co", planName: "Growth", endedOn: new Date("2027-01-14T10:00:00Z") };

  it("says no renewal payment came through for a billed plan", () => {
    const email = sellerSubscriptionExpiredEmail({ ...base, billed: true });
    expect(email.subject).toContain("Growth plan has ended");
    expect(email.text).toContain("no renewal payment came through");
    expect(email.text).toContain("14 Jan 2027");
  });

  it("doesn't mention a missing payment for an admin-granted plan", () => {
    const email = sellerSubscriptionExpiredEmail({ ...base, billed: false });
    expect(email.text).not.toContain("payment");
    expect(email.text).toContain("moved to the Free plan");
  });
});
