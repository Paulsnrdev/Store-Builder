// Sample data for every email template, used by the dev preview at /dev/emails
// and by the template tests. The "edge cases" entries exist to catch layout
// breakage: long names, missing photos and logos, a light store colour, a
// foreign currency, no store contact details and a long order.

import type { Email } from "@/lib/email-layout";
import type { OrderEmailData } from "@/lib/order-email";
import * as t from "@/lib/email-templates";

const SAMPLE_IMAGE = "https://res.cloudinary.com/demo/image/upload/sample.jpg";
const PLACED_AT = new Date("2026-12-14T10:24:00Z");
const VERIFY_URL = "http://localhost:3000/verify-email/8d2f6b1c9e4a7d3f0b5c2e8a1f6d9b4c7e0a3f5d8b2c6e9a1d4f7b0c3e5a8d2f";

const order: OrderEmailData = {
  store: {
    name: "Ada & Co",
    slug: "ada-and-co",
    logoUrl: null,
    accent: "#11784e",
    email: "hello@adaandco.ng",
    phone: "0803 123 4567",
    whatsappNumber: "2348031234567",
    bank: { bankName: "GTBank", accountNumber: "0123456789", accountName: "Ada & Co Ventures" },
  },
  orderNumber: "ORD-7KQ2M9",
  status: "PAID",
  placedAt: PLACED_AT,
  currency: "NGN",
  customer: { name: "Chiamaka Okafor", email: "chiamaka@example.com", phone: "0812 345 6789" },
  items: [
    { productName: "Linen Shirt", variantName: "Size M / Sand", quantity: 2, unitPrice: 18500, total: 37000, imageUrl: SAMPLE_IMAGE },
    { productName: "Leather Sandals", variantName: null, quantity: 1, unitPrice: 24000, total: 24000, imageUrl: SAMPLE_IMAGE },
  ],
  subtotal: 61000,
  shippingCost: 2500,
  discount: 6100,
  discountCode: "WELCOME10",
  total: 57400,
  paymentMethod: "PAYSTACK",
  transferAccount: null,
  shippingAddress: { address: "14 Admiralty Way, Lekki Phase 1", state: "Lagos" },
  customerNote: null,
  trackingNote: null,
  orderUrl: "http://localhost:3000/shop/ada-and-co/order/ORD-7KQ2M9",
  dashboardUrl: "http://localhost:3000/dashboard/orders/sample",
};

const edgeCaseOrder: OrderEmailData = {
  ...order,
  store: {
    name: "The Extraordinarily Long Named Boutique of Handmade Things & Co",
    slug: "long-boutique",
    logoUrl: null,
    accent: "#f2d544",
    email: null,
    phone: null,
    whatsappNumber: null,
    bank: null,
  },
  orderNumber: "ORD-LONG01",
  currency: "USD",
  customer: { name: "Oluwaseyifunmilayo Adebayo-Williamson Chukwuemeka", email: "seyi@example.com", phone: "+234 803 000 0000" },
  items: [
    {
      productName: "Hand-woven Aso Oke Ceremonial Fabric Set with Matching Gele, Ipele and Embroidered Agbada Trim",
      variantName: "Royal Blue / Gold Thread / Extra Long Length (6 yards)",
      quantity: 12,
      unitPrice: 1249.99,
      total: 14999.88,
      imageUrl: null,
    },
    ...Array.from({ length: 5 }, (_, i) => ({
      productName: `Beaded Bracelet ${i + 1}`,
      variantName: null,
      quantity: 1,
      unitPrice: 15,
      total: 15,
      imageUrl: i % 2 ? SAMPLE_IMAGE : null,
    })),
  ],
  subtotal: 15074.88,
  shippingCost: 0,
  discount: 0,
  discountCode: null,
  total: 15074.88,
  shippingAddress: { address: "Plot 1234, Cadastral Zone B07, Off Ahmadu Bello Way, Behind the Federal Secretariat Complex", state: "FCT" },
  customerNote: "Please call before delivery.\nThe gate is the second one on the left, painted green.",
};

const withdrawal = {
  storeName: "Ada & Co",
  amount: 125000,
  bankName: "Guaranty Trust Bank",
  accountNumber: "0123456789",
  reference: "WD-5f3c2a1e-8b7d-4c61-9a2f-1d0e3b4c5a6f",
  requestedAt: new Date("2026-12-14T09:12:00Z"),
};

const reminder = {
  name: "Chiamaka Okafor",
  storeName: "Ada & Co",
  storeSlug: "ada-and-co",
  stopUrl: "http://localhost:3000/reminders/stop?store=sample&token=sample",
};

export type EmailPreview = { id: string; group: string; label: string; render: () => Email };

export const emailPreviews: EmailPreview[] = [
  // Customer
  { id: "customer-order-pending-bank", group: "Customer", label: "Order received: bank transfer", render: () => t.customerOrderPendingEmail({ ...order, status: "PENDING", paymentMethod: "BANK_TRANSFER" }) },
  { id: "customer-order-pending-auto-transfer", group: "Customer", label: "Order received: automatic bank transfer", render: () => t.customerOrderPendingEmail({ ...order, status: "PENDING", paymentMethod: "BANK_TRANSFER", transferAccount: { bankName: "Wema Bank", accountNumber: "9912345678", expiresAt: new Date("2026-12-14T10:30:00Z") } }) },
  { id: "customer-order-pending-no-bank", group: "Customer", label: "Order received: no bank details", render: () => t.customerOrderPendingEmail({ ...order, status: "PENDING", paymentMethod: "BANK_TRANSFER", store: { ...order.store, bank: null } }) },
  { id: "customer-order-pending-cod", group: "Customer", label: "Order received: cash on delivery", render: () => t.customerOrderPendingEmail({ ...order, status: "PENDING", paymentMethod: "CASH_ON_DELIVERY" }) },
  { id: "customer-order-paid", group: "Customer", label: "Payment confirmed", render: () => t.customerOrderPaidEmail(order) },
  { id: "customer-order-paid-edge", group: "Customer", label: "Payment confirmed: edge cases", render: () => t.customerOrderPaidEmail(edgeCaseOrder) },
  { id: "customer-order-processing", group: "Customer", label: "Processing", render: () => t.customerOrderProcessingEmail({ ...order, status: "PROCESSING" }) },
  { id: "customer-order-shipped", group: "Customer", label: "Shipped", render: () => t.customerOrderShippedEmail({ ...order, status: "SHIPPED", trackingNote: "GIG Logistics, waybill 4410293. Expected Thursday." }) },
  { id: "customer-order-shipped-plain", group: "Customer", label: "Shipped: no tracking note", render: () => t.customerOrderShippedEmail({ ...edgeCaseOrder, status: "SHIPPED" }) },
  { id: "customer-order-delivered", group: "Customer", label: "Delivered", render: () => t.customerOrderDeliveredEmail({ ...order, status: "DELIVERED" }) },
  { id: "customer-order-cancelled", group: "Customer", label: "Cancelled", render: () => t.customerOrderCancelledEmail({ ...order, status: "CANCELLED" }) },
  { id: "customer-order-refunded", group: "Customer", label: "Refunded", render: () => t.customerOrderRefundedEmail({ ...order, status: "REFUNDED" }) },
  { id: "customer-order-expired", group: "Customer", label: "Expired: automatic bank transfer", render: () => t.customerOrderExpiredEmail({ ...order, status: "EXPIRED" }) },
  { id: "customer-order-expired-edge", group: "Customer", label: "Expired: edge cases", render: () => t.customerOrderExpiredEmail({ ...edgeCaseOrder, status: "EXPIRED" }) },

  // Seller
  { id: "seller-order-pending", group: "Seller", label: "New order: awaiting payment", render: () => t.sellerOrderPendingEmail({ ...order, status: "PENDING", paymentMethod: "BANK_TRANSFER", customerNote: "Gift wrap please!" }) },
  { id: "seller-order-pending-cod", group: "Seller", label: "New order: cash on delivery", render: () => t.sellerOrderPendingEmail({ ...order, status: "PENDING", paymentMethod: "CASH_ON_DELIVERY" }) },
  { id: "seller-order-paid", group: "Seller", label: "New paid order: card", render: () => t.sellerOrderPaidEmail(order) },
  { id: "seller-order-paid-transfer", group: "Seller", label: "New paid order: bank transfer", render: () => t.sellerOrderPaidEmail({ ...order, paymentMethod: "BANK_TRANSFER" }) },
  { id: "seller-order-paid-edge", group: "Seller", label: "New paid order: edge cases", render: () => t.sellerOrderPaidEmail(edgeCaseOrder) },

  // Account
  { id: "account-welcome", group: "Account", label: "Welcome: password sign-up (with verify)", render: () => t.welcomeSellerEmail({ name: "Chiamaka Okafor", storeName: "Ada & Co", storeSlug: "ada-and-co", verifyUrl: VERIFY_URL }) },
  { id: "account-welcome-google", group: "Account", label: "Welcome: Google sign-up", render: () => t.welcomeSellerEmail({ name: "Chiamaka Okafor", storeName: "Ada & Co", storeSlug: "ada-and-co" }) },
  { id: "account-welcome-no-name", group: "Account", label: "Welcome: no name (Google sign-up)", render: () => t.welcomeSellerEmail({ name: null, storeName: "Ada & Co", storeSlug: "ada-and-co" }) },
  { id: "account-verify-email", group: "Account", label: "Verify email (resend)", render: () => t.verifyEmailEmail({ name: "Chiamaka Okafor", verifyUrl: VERIFY_URL }) },
  { id: "account-setup-reminder-1", group: "Account", label: "Setup reminder 1: nothing done", render: () => t.setupReminderEmail({ ...reminder, number: 1, isLast: false, progress: { emailVerified: false, hasProducts: false, hasPayments: false } }) },
  { id: "account-setup-reminder-2", group: "Account", label: "Setup reminder 2: partly done", render: () => t.setupReminderEmail({ ...reminder, number: 2, isLast: false, progress: { emailVerified: true, hasProducts: true, hasPayments: false } }) },
  { id: "account-setup-reminder-3", group: "Account", label: "Setup reminder 3: last one", render: () => t.setupReminderEmail({ ...reminder, number: 3, isLast: true, progress: { emailVerified: true, hasProducts: true, hasPayments: true } }) },
  { id: "account-password-reset", group: "Account", label: "Password reset", render: () => t.passwordResetEmail({ resetUrl: "http://localhost:3000/reset-password/3f9c2a7e1b5d48c6a0e2f71d9b4c8a65e3f1d7b9c2a4e6f8d0b1c3e5a7f9d2b4" }) },
  { id: "account-password-changed", group: "Account", label: "Password changed", render: () => t.passwordChangedEmail({ name: "Chiamaka Okafor", changedAt: PLACED_AT }) },
  { id: "account-staff-invite", group: "Account", label: "Staff invitation", render: () => t.staffInviteEmail({ storeName: "Ada & Co", acceptUrl: "http://localhost:3000/staff-invite/sample-token" }) },

  // Billing
  { id: "billing-active", group: "Billing", label: "Plan active", render: () => t.sellerSubscriptionActiveEmail({ storeName: "Ada & Co", planName: "Growth", currentPeriodEnd: new Date("2027-01-14T10:00:00Z") }) },
  { id: "billing-canceled", group: "Billing", label: "Plan canceled", render: () => t.sellerSubscriptionCanceledEmail({ storeName: "Ada & Co", planName: "Growth", accessUntil: new Date("2027-01-14T10:00:00Z") }) },
  { id: "billing-past-due", group: "Billing", label: "Renewal failed", render: () => t.sellerSubscriptionPastDueEmail({ storeName: "Ada & Co", planName: "Growth" }) },
  { id: "billing-expired", group: "Billing", label: "Plan ended: no renewal", render: () => t.sellerSubscriptionExpiredEmail({ storeName: "Ada & Co", planName: "Growth", endedOn: new Date("2027-01-14T10:00:00Z"), billed: true }) },
  { id: "billing-expired-granted", group: "Billing", label: "Plan ended: admin-granted", render: () => t.sellerSubscriptionExpiredEmail({ storeName: "Ada & Co", planName: "Growth", endedOn: new Date("2027-01-14T10:00:00Z"), billed: false }) },
  { id: "withdrawal-completed", group: "Billing", label: "Withdrawal sent", render: () => t.sellerWithdrawalCompletedEmail(withdrawal) },
  { id: "withdrawal-failed", group: "Billing", label: "Withdrawal failed", render: () => t.sellerWithdrawalFailedEmail(withdrawal) },
  { id: "withdrawal-failed-no-bank", group: "Billing", label: "Withdrawal failed: bank details since removed", render: () => t.sellerWithdrawalFailedEmail({ ...withdrawal, amount: 999.5, bankName: null, accountNumber: null }) },

  // Support
  { id: "support-contact-form", group: "Support", label: "Contact form (to team)", render: () => t.supportContactEmail({ name: "Tunde Bakare", email: "tunde@example.com", message: "Hi,\n\nCan I connect a custom domain on the Growth plan?\n\nThanks" }) },
  { id: "support-acknowledgement", group: "Support", label: "Contact receipt (to sender)", render: () => t.contactAcknowledgementEmail() },
  { id: "support-forward", group: "Support", label: "Forwarded support email (to team)", render: () => t.supportForwardEmail({ from: "Tunde Bakare <tunde@example.com>", to: ["support@storehike.site"], subject: "Payout not received", receivedAt: new Date("2026-12-14T08:00:46Z"), html: "<p>Hi,</p><p>I requested a withdrawal yesterday and it still hasn't reached my account. Reference WD-5f3c2a1e.</p><p>Thanks,<br>Tunde</p>", text: "Hi,\n\nI requested a withdrawal yesterday and it still hasn't reached my account. Reference WD-5f3c2a1e.\n\nThanks,\nTunde" }) },
  { id: "support-forward-plain", group: "Support", label: "Forwarded support email: plain text, no subject", render: () => t.supportForwardEmail({ from: "stephmary250@example.com", to: ["support@storehike.site"], subject: null, receivedAt: new Date("2026-12-14T08:00:46Z"), html: null, text: "Guy" }) },
  { id: "support-job-failed", group: "Support", label: "Scheduled job failed (to team)", render: () => t.scheduledJobFailedEmail({ job: "expire-orders", url: "https://www.storehike.site/api/cron/expire-orders", status: 401, attempts: 1, response: '{"error":"Unauthorized"}', failedAt: new Date("2026-12-14T15:05:00Z") }) },
  { id: "support-job-failed-timeout", group: "Support", label: "Scheduled job failed: no response", render: () => t.scheduledJobFailedEmail({ job: "setup-reminders", url: "https://www.storehike.site/api/cron/setup-reminders", status: null, attempts: 3, response: "", failedAt: new Date("2026-12-15T08:02:00Z") }) },
  { id: "support-underpaid-order", group: "Support", label: "Underpaid bank transfer (to team)", render: () => t.underpaidOrderEmail({ storeName: "Ada & Co", orderNumber: "ORD-7KQ2MX", customerName: "Chidi Okafor", customerPhone: "08031234567", expected: 48500, received: 4850, currency: "NGN", reference: "T123456789", receivedAt: new Date("2026-12-15T10:12:00Z") }) },
];
