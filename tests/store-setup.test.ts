import { describe, expect, it } from "vitest";
import { hasPaymentMethod, setupSteps } from "@/lib/store-setup";

describe("a way to get paid", () => {
  const none = { bankName: null, bankAccountNumber: null, paystackPublicKey: null };

  it("counts full bank details or a Paystack key", () => {
    expect(hasPaymentMethod({ ...none, bankName: "GTBank", bankAccountNumber: "0123456789" })).toBe(true);
    expect(hasPaymentMethod({ ...none, paystackPublicKey: "pk_live_x" })).toBe(true);
  });

  it("doesn't count half-filled bank details", () => {
    expect(hasPaymentMethod({ ...none, bankName: "GTBank" })).toBe(false);
    expect(hasPaymentMethod(none)).toBe(false);
  });
});

describe("setup steps", () => {
  it("lists the four go-live steps in order, ticking off what's done", () => {
    const steps = setupSteps({ emailVerified: true, hasProducts: false, hasPayments: true, isPublished: false });
    expect(steps.map((s) => s.key)).toEqual(["email", "product", "payments", "publish"]);
    expect(steps.map((s) => s.done)).toEqual([true, false, true, false]);
  });

  it("links every step except email verification, which is done from the banner", () => {
    const steps = setupSteps({ emailVerified: false, hasProducts: false, hasPayments: false, isPublished: false });
    expect(steps.find((s) => s.key === "email")?.href).toBeNull();
    expect(steps.filter((s) => s.key !== "email").every((s) => s.href?.startsWith("/dashboard/"))).toBe(true);
  });
});
