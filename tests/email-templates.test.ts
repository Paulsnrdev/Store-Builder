import { describe, expect, it } from "vitest";
import {
  customerOrderExpiredEmail,
  scheduledJobFailedEmail,
  customerOrderPaidEmail,
  customerOrderPendingEmail,
  customerOrderRefundedEmail,
  customerOrderShippedEmail,
  sellerOrderPaidEmail,
  sellerOrderPendingEmail,
  sellerWithdrawalCompletedEmail,
  sellerWithdrawalFailedEmail,
  setupReminderEmail,
  supportForwardEmail,
  underpaidOrderEmail,
  verifyEmailEmail,
  welcomeSellerEmail,
} from "@/lib/email-templates";
import { safeColor, textOn } from "@/lib/email-layout";
import { emailPreviews } from "@/lib/email-previews";
import { formatMoney } from "@/lib/format";
import type { OrderEmailData } from "@/lib/order-email";

const order: OrderEmailData = {
  store: {
    name: "Ada & Co",
    slug: "ada-and-co",
    logoUrl: null,
    accent: "#11784e",
    email: "hello@ada.example",
    phone: null,
    whatsappNumber: null,
    bank: { bankName: "GTBank", accountNumber: "0123456789", accountName: "<b>Ada</b>" },
  },
  orderNumber: "ORD-ABC123",
  status: "PAID",
  placedAt: new Date("2026-12-14T10:00:00Z"),
  currency: "NGN",
  customer: { name: '<a href="https://evil.example">Click me</a>', email: "c@example.com", phone: "0800" },
  items: [{ productName: "<img src=x onerror=alert(1)>", variantName: "<b>Large</b>", quantity: 2, unitPrice: 2500, total: 5000, imageUrl: null }],
  subtotal: 5000,
  shippingCost: 1500,
  discount: 0,
  discountCode: null,
  total: 6500,
  paymentMethod: "BANK_TRANSFER",
  transferAccount: null,
  shippingAddress: { address: "<script>x</script> Street", state: "Lagos" },
  customerNote: "<i>ring twice</i>",
  trackingNote: "<i>GIG</i> #42",
  orderUrl: "http://localhost:3000/shop/ada-and-co/order/ORD-ABC123",
  dashboardUrl: "http://localhost:3000/dashboard/orders/1",
};

describe("order emails", () => {
  it("escapes customer-supplied names instead of rendering them as HTML", () => {
    const { html } = sellerOrderPaidEmail(order);
    expect(html).not.toContain('<a href="https://evil.example">');
    expect(html).toContain("&lt;a href=&quot;https://evil.example&quot;&gt;Click me&lt;/a&gt;");
  });

  it("escapes seller-supplied product, variant and store names", () => {
    const { html } = customerOrderPaidEmail(order);
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<b>Large</b>");
    expect(html).toContain("Ada &amp; Co");
  });

  it("escapes addresses, notes, bank details and tracking notes", () => {
    expect(sellerOrderPendingEmail(order).html).not.toContain("<i>ring twice</i>");
    expect(customerOrderPendingEmail(order).html).not.toContain("<script>");
    expect(customerOrderPendingEmail(order).html).not.toContain("<b>Ada</b>");
    expect(customerOrderShippedEmail(order).html).toContain("&lt;i&gt;GIG&lt;/i&gt; #42");
  });

  it("keeps subjects and the text version as plain text", () => {
    expect(customerOrderPaidEmail(order).subject).toBe("Payment received for order ORD-ABC123 | Ada & Co");
    expect(customerOrderPaidEmail(order).text).toContain("Ada & Co");
  });

  it("gives automatic bank-transfer customers the order's own account and deadline, not the store's account", () => {
    const { text, html } = customerOrderPendingEmail({
      ...order,
      status: "PENDING",
      transferAccount: { bankName: "Wema Bank", accountNumber: "9912345678", expiresAt: new Date("2026-12-14T10:30:00Z") },
    });
    expect(text).toContain("Account number: 9912345678");
    expect(text).toContain("Pay by bank transfer before 14 Dec 2026, 11:30 WAT");
    expect(html).not.toContain("0123456789");
  });

  it("shows the store's bank details to bank-transfer customers, and says so when there are none", () => {
    expect(customerOrderPendingEmail(order).text).toContain("0123456789");
    expect(customerOrderPendingEmail({ ...order, store: { ...order.store, bank: null } }).text).toContain("will send you bank transfer details");
  });

  it("puts delivery and the total in the receipt", () => {
    const { text } = customerOrderPaidEmail(order);
    expect(text).toContain("Delivery: ₦1,500");
    expect(text).toContain("Total: ₦6,500");
    expect(text).toContain("2 × <img src=x onerror=alert(1)> (<b>Large</b>): ₦5,000");
  });

  it("tells an expired order's customer how to order again and who to contact about a late transfer", () => {
    const { subject, html, text } = customerOrderExpiredEmail({ ...order, status: "EXPIRED" });
    expect(subject).toBe("Your order ORD-ABC123 has expired | Ada & Co");
    expect(html).toContain('/shop/ada-and-co"');
    expect(text).toContain("Contact Ada & Co with your order number");
    expect(text).toContain("Total: ₦6,500");
  });
});

describe("verification emails", () => {
  const verifyUrl = "https://storehike.site/verify-email/abc123";

  it("puts the verify link first in a password sign-up's welcome email", () => {
    const { html, text } = welcomeSellerEmail({ name: "Ada Obi", storeName: "Ada & Co", storeSlug: "ada-and-co", verifyUrl });
    expect(html).toContain(`href="${verifyUrl}"`);
    expect(text.indexOf(verifyUrl)).toBeLessThan(text.indexOf("Add your products"));
  });

  it("leaves the verify step out of a Google sign-up's welcome email", () => {
    const { text } = welcomeSellerEmail({ name: "Ada Obi", storeName: "Ada & Co", storeSlug: "ada-and-co" });
    expect(text).not.toContain("verify-email");
    expect(text).toContain("Go to your dashboard");
  });

  it("includes the link and its expiry in the resend email", () => {
    const { text } = verifyEmailEmail({ name: null, verifyUrl });
    expect(text).toContain(verifyUrl);
    expect(text).toContain("24 hours");
    expect(text).toContain("Hi there");
  });
});

describe("setup reminders", () => {
  const base = { name: "Ada Obi", storeName: "Ada & Co", storeSlug: "ada-and-co", stopUrl: "https://storehike.site/reminders/stop?x" };

  it("ticks off finished steps and points the button at the next one", () => {
    const { text } = setupReminderEmail({ ...base, number: 2, isLast: false, progress: { emailVerified: true, hasProducts: false, hasPayments: true } });
    expect(text).toContain("2 OF 4 STEPS DONE");
    expect(text).toContain("1. Verify your email: done");
    // The main button is the first unfinished step.
    expect(text).toContain("Add your first product: http");
  });

  it("says when it's the last reminder, and always offers a way to stop them", () => {
    const last = setupReminderEmail({ ...base, number: 3, isLast: true, progress: { emailVerified: true, hasProducts: true, hasPayments: true } });
    expect(last.text).toContain("This is the last reminder");
    expect(last.text).toContain("Stop these reminders: https://storehike.site/reminders/stop?x");
    expect(last.text).toContain("Publish your store: http");
  });
});

describe("withdrawal emails", () => {
  const withdrawal = {
    storeName: "<b>Ada</b>",
    amount: 125000,
    bankName: "GTBank",
    accountNumber: "0123456789",
    reference: "WD-abc",
    requestedAt: new Date("2026-12-14T09:12:00Z"),
  };

  it("shows only the last four digits of the bank account", () => {
    for (const email of [sellerWithdrawalCompletedEmail(withdrawal), sellerWithdrawalFailedEmail(withdrawal)]) {
      expect(email.html).not.toContain("0123456789");
      expect(email.text).not.toContain("0123456789");
      expect(email.text).toContain("GTBank ••••6789");
    }
  });

  it("puts the amount in the subject and says a failed amount went back to the balance", () => {
    expect(sellerWithdrawalCompletedEmail(withdrawal).subject).toBe("Your withdrawal of ₦125,000 has been sent | StoreHike");
    const failed = sellerWithdrawalFailedEmail(withdrawal);
    expect(failed.subject).toBe("Your withdrawal of ₦125,000 didn't go through | StoreHike");
    expect(failed.text).toContain("returned to your StoreHike balance");
    expect(failed.text).toContain("WD-abc");
  });

  it("escapes the store name", () => {
    expect(sellerWithdrawalFailedEmail(withdrawal).html).not.toContain("<b>Ada</b>");
  });
});

describe("scheduled job alert", () => {
  it("names the job and result, and escapes the response it quotes", () => {
    const email = scheduledJobFailedEmail({
      job: "expire-orders",
      url: "https://www.storehike.site/api/cron/expire-orders",
      status: 500,
      attempts: 1,
      response: "<script>alert(1)</script>",
      failedAt: new Date("2026-12-14T15:05:00Z"),
    });
    expect(email.subject).toBe("[Alert] Scheduled job failed: expire-orders");
    expect(email.text).toContain("Result: HTTP 500");
    expect(email.html).not.toContain("<script>alert(1)</script>");
  });
});

describe("seller paid email", () => {
  it("asks the seller to check card payments in Paystack, by amount and order number", () => {
    const email = sellerOrderPaidEmail({ ...order, paymentMethod: "PAYSTACK" });
    expect(email.text).toContain("Check the payment before you ship");
    expect(email.text).toContain(order.orderNumber);
    expect(email.text).toContain("Card payment reported");
  });

  it("doesn't warn when the buyer's browser didn't report the payment", () => {
    const email = sellerOrderPaidEmail({ ...order, paymentMethod: "BANK_TRANSFER" });
    expect(email.text).not.toContain("Check the payment before you ship");
    expect(email.text).toContain("Payment received");
  });
});

describe("refund email", () => {
  it("doesn't promise when the money arrives, since the store refunds it directly", () => {
    const email = customerOrderRefundedEmail(order);
    expect(email.text).toContain("marked order ORD-");
    expect(email.text).toContain("returns the money to you directly");
    expect(email.text).not.toMatch(/business days/);
  });
});

describe("underpaid order alert", () => {
  it("shows both amounts and escapes the customer's name", () => {
    const email = underpaidOrderEmail({
      storeName: "Ada & Co",
      orderNumber: "ORD-7KQ2MX",
      customerName: "<b>Chidi</b>",
      customerPhone: "08031234567",
      expected: 48500,
      received: 4850,
      currency: "NGN",
      reference: "T123456789",
      receivedAt: new Date("2026-12-15T10:12:00Z"),
    });
    expect(email.subject).toBe("[Alert] Underpaid order ORD-7KQ2MX (Ada & Co)");
    expect(email.text).toContain(formatMoney(48500));
    expect(email.text).toContain(formatMoney(4850));
    expect(email.html).not.toContain("<b>Chidi</b>");
  });
});

describe("support forward", () => {
  const email = {
    from: '"<b>Eve</b>" <eve@example.com>',
    to: ["support@storehike.site"],
    subject: "Help",
    receivedAt: new Date("2026-12-14T08:00:46Z"),
    html: "<p>Original <em>message</em></p>",
    text: "Original message",
  };

  it("keeps the sender's message as written but escapes the header it adds", () => {
    const { subject, html, text } = supportForwardEmail(email);
    expect(subject).toBe("[Support] Help");
    expect(html).toContain("<p>Original <em>message</em></p>");
    expect(html).not.toContain("<b>Eve</b>");
    expect(text).toContain("Received: 14 Dec 2026, 09:00 WAT");
    expect(text).toContain("Original message");
  });

  it("escapes a plain-text-only message", () => {
    const { html } = supportForwardEmail({ ...email, html: null, text: "<script>x</script>" });
    expect(html).not.toContain("<script>x</script>");
  });
});

describe("every preview", () => {
  it.each(emailPreviews.map((p) => [p.id, p] as const))("%s renders complete HTML and text", (_id, preview) => {
    const email = preview.render();
    expect(email.subject.length).toBeGreaterThan(0);
    expect(email.html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(email.text.length).toBeGreaterThan(50);
    for (const output of [email.subject, email.html, email.text]) {
      expect(output).not.toMatch(/undefined|NaN|\[object Object\]|>null</);
    }
    // Copy style: the site avoids em dashes.
    expect(email.text).not.toContain("—");
  });
});

describe("store colours", () => {
  it("only accepts plain hex colours, since they land in style attributes", () => {
    expect(safeColor("#AbCdEf")).toBe("#AbCdEf");
    expect(safeColor("red;background:url(https://evil.example)")).toBe("#11784e");
    expect(safeColor(null)).toBe("#11784e");
  });

  it("picks readable button text for light and dark accents", () => {
    expect(textOn("#11784e")).toBe("#ffffff");
    expect(textOn("#111827")).toBe("#ffffff");
    expect(textOn("#f2d544")).toBe("#0d1f17");
  });
});

describe("formatMoney", () => {
  it("formats whole and fractional amounts in the store's currency", () => {
    expect(formatMoney(5000)).toBe("₦5,000");
    expect(formatMoney(1234.5, "USD")).toBe("$1,234.50");
  });

  it("falls back to the raw code for an unknown currency", () => {
    expect(formatMoney(10, "NOPE")).toBe("NOPE 10");
  });
});
