// What a new store needs before it can sell. Used by the dashboard's setup notice and the
// setup reminder emails, so the two always agree on what's left to do.

/** A way for customers to pay: bank details for transfers, or the seller's own Paystack key. */
export function hasPaymentMethod(store: { bankName: string | null; bankAccountNumber: string | null; paystackPublicKey: string | null }) {
  return Boolean((store.bankName && store.bankAccountNumber) || store.paystackPublicKey);
}

export type SetupStep = { key: string; label: string; detail: string; href: string | null; done: boolean };

export function setupSteps(progress: { emailVerified: boolean; hasProducts: boolean; hasPayments: boolean; isPublished: boolean }): SetupStep[] {
  return [
    {
      key: "email",
      label: "Verify your email",
      detail: "Needed before your store can go live. Use Resend in the banner above if the link expired.",
      href: null,
      done: progress.emailVerified,
    },
    {
      key: "product",
      label: "Add your first product",
      detail: "Photos, prices and stock. Sizes and colours work as variants.",
      href: "/dashboard/products/new",
      done: progress.hasProducts,
    },
    {
      key: "payments",
      label: "Add your bank details",
      detail: "So customers can pay you by bank transfer.",
      href: "/dashboard/settings",
      done: progress.hasPayments,
    },
    {
      key: "publish",
      label: "Publish your store",
      detail: "Switch it live so customers can find it.",
      href: "/dashboard/settings",
      done: progress.isPublished,
    },
  ];
}
