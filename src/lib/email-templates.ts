// Every email StoreHike sends. Each function returns { subject, html, text },
// ready to spread into sendEmail().
//
// Two identities:
// - Platform emails (accounts, billing, a seller's new orders) carry StoreHike's
//   header and footer.
// - Customer order emails speak for the seller's store: its logo, name and
//   accent colour, with StoreHike only credited in the footer.
//
// Copy stays short and transactional on purpose: these are receipts and
// notices, and reading like one is also what keeps them out of the
// Promotions tab.

import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { paymentMethodLabel } from "@/lib/order-status-display";
import type { OrderEmailData } from "@/lib/order-email";
import {
  APP_URL,
  FONT,
  SUPPORT_EMAIL,
  amountHighlight,
  button,
  callout,
  color,
  details,
  escapeHtml,
  heading,
  inline,
  lineItems,
  linkFallback,
  lines,
  paragraph,
  pill,
  platformFooter,
  platformHeader,
  progress,
  quote,
  renderEmail,
  sectionLabel,
  steps,
  storeFooter,
  storeHeader,
  storeUrl,
  strong,
  totals,
  type Email,
  type Part,
  type Row,
} from "@/lib/email-layout";

export type { OrderEmailData };

const ACCOUNT_REASON = "you have a StoreHike account";
const SELLER_REASON = "you run a store on StoreHike";

function firstName(name: string | null | undefined): string {
  return name?.trim().split(/\s+/)[0] || "there";
}

// ---------------------------------------------------------------------------
// Shared order sections
// ---------------------------------------------------------------------------

function money(data: OrderEmailData, amount: number): string {
  return formatMoney(amount, data.currency);
}

function orderSummary(data: OrderEmailData, extra: Row[] = []): Part {
  return details([
    ["Order number", data.orderNumber],
    ["Order date", formatDate(data.placedAt)],
    ["Payment method", paymentMethodLabel[data.paymentMethod] ?? data.paymentMethod],
    ...extra,
  ]);
}

function orderItems(data: OrderEmailData, label = "Your"): Part[] {
  const rows: Row[] = [
    ["Subtotal", money(data, data.subtotal)],
    ["Delivery", data.shippingCost > 0 ? money(data, data.shippingCost) : "Free"],
  ];
  if (data.discount > 0) {
    rows.push([data.discountCode ? `Discount (${data.discountCode})` : "Discount", `−${money(data, data.discount)}`]);
  }
  return [
    sectionLabel(data.items.length === 1 ? `${label} item` : `${label} items (${data.items.length})`),
    lineItems(
      data.items.map((item) => ({
        ...item,
        unitPrice: money(data, item.unitPrice),
        total: money(data, item.total),
      }))
    ),
    totals(rows, ["Total", money(data, data.total)]),
  ];
}

function stateLabel(state: string): string {
  return !state || state === "FCT" ? state : `${state} State`;
}

function deliveryAddress(data: OrderEmailData, title = "Delivery address"): Part[] {
  if (!data.shippingAddress) return [];
  return [
    sectionLabel(title),
    lines([data.customer.name, data.shippingAddress.address, stateLabel(data.shippingAddress.state), data.customer.phone].filter(Boolean)),
  ];
}

const PROGRESS_STEPS = ["Confirmed", "Processing", "Shipped", "Delivered"];

function customerEmail(data: OrderEmailData, opts: { subject: string; preheader: string; body: Part[] }) {
  return renderEmail({
    subject: opts.subject,
    preheader: opts.preheader,
    header: storeHeader(data.store),
    body: opts.body,
    footer: storeFooter(data.store, `you placed order ${data.orderNumber} with ${data.store.name}`),
  });
}

function viewOrderButton(data: OrderEmailData): Part {
  return button("View order status", data.orderUrl, data.store.accent);
}

// ---------------------------------------------------------------------------
// Customer order emails (store-branded)
// ---------------------------------------------------------------------------

function paymentInstructions(data: OrderEmailData): Part {
  const amount = money(data, data.total);
  if (data.paymentMethod === "CASH_ON_DELIVERY") {
    return callout({ title: "Pay on delivery", body: [inline`Please have ${strong(amount)} ready for the courier when your order arrives.`] });
  }
  if (data.transferAccount) {
    const deadline = formatDateTime(data.transferAccount.expiresAt);
    return callout({
      title: `Pay by bank transfer before ${deadline}`,
      tone: "warning",
      rows: [
        ["Amount", strong(amount)],
        ["Bank", data.transferAccount.bankName],
        ["Account number", strong(data.transferAccount.accountNumber)],
      ],
      body: [
        "This account was created for this order only. Transfer the exact amount and your order is confirmed automatically.",
        inline`After ${strong(deadline)} the order expires, so please don't pay into this account after that.`,
      ],
    });
  }
  if (!data.store.bank) {
    return callout({
      title: "Complete your payment",
      tone: "warning",
      body: [`${data.store.name} will send you bank transfer details shortly. Your order is confirmed once payment is received.`],
    });
  }
  return callout({
    title: "Complete your payment by bank transfer",
    tone: "warning",
    rows: [
      ["Amount", strong(amount)],
      ["Bank", data.store.bank.bankName],
      ["Account number", strong(data.store.bank.accountNumber)],
      ["Account name", data.store.bank.accountName],
    ],
    body: [`${data.store.name} will confirm your order once payment is received.`],
  });
}

/** Bank transfer / cash on delivery: order placed but payment not yet confirmed. */
export function customerOrderPendingEmail(data: OrderEmailData) {
  const cod = data.paymentMethod === "CASH_ON_DELIVERY";
  return customerEmail(data, {
    subject: `Order ${data.orderNumber} received | ${data.store.name}`,
    preheader: cod
      ? `We've got your order. Payment of ${money(data, data.total)} is due on delivery.`
      : data.transferAccount
        ? `Pay ${money(data, data.total)} to ${data.transferAccount.bankName} ${data.transferAccount.accountNumber} before ${formatDateTime(data.transferAccount.expiresAt)}.`
        : `We've got your order. Here's how to pay ${money(data, data.total)} by bank transfer.`,
    body: [
      pill(cod ? "Order received" : "Awaiting payment", cod ? "neutral" : "warning"),
      heading(`Thanks for your order, ${firstName(data.customer.name)}`),
      paragraph(inline`${data.store.name} has received order ${strong(data.orderNumber)}.`),
      paymentInstructions(data),
      orderSummary(data),
      ...orderItems(data),
      ...deliveryAddress(data),
      viewOrderButton(data),
    ],
  });
}

/** Payment confirmed: Paystack callback, the bank-transfer webhook, or the seller marking it paid. */
export function customerOrderPaidEmail(data: OrderEmailData) {
  return customerEmail(data, {
    subject: `Payment received for order ${data.orderNumber} | ${data.store.name}`,
    preheader: `Your payment of ${money(data, data.total)} is confirmed. Here's your receipt.`,
    body: [
      pill("Payment confirmed", "success"),
      heading(`Thanks, ${firstName(data.customer.name)}. Your order is confirmed.`),
      paragraph(inline`${data.store.name} has received your payment for order ${strong(data.orderNumber)}. We'll email you again when it ships.`),
      progress(PROGRESS_STEPS, 0, data.store.accent),
      orderSummary(data, [["Amount paid", strong(money(data, data.total))]]),
      ...orderItems(data),
      ...deliveryAddress(data),
      viewOrderButton(data),
    ],
  });
}

export function customerOrderProcessingEmail(data: OrderEmailData) {
  return customerEmail(data, {
    subject: `We're preparing order ${data.orderNumber} | ${data.store.name}`,
    preheader: `${data.store.name} is getting your order ready.`,
    body: [
      pill("Processing"),
      heading("We're preparing your order"),
      paragraph(inline`${data.store.name} is getting order ${strong(data.orderNumber)} ready. You'll get another email as soon as it's on its way.`),
      progress(PROGRESS_STEPS, 1, data.store.accent),
      ...orderItems(data),
      ...deliveryAddress(data),
      viewOrderButton(data),
    ],
  });
}

export function customerOrderShippedEmail(data: OrderEmailData) {
  return customerEmail(data, {
    subject: `Your order ${data.orderNumber} has shipped | ${data.store.name}`,
    preheader: data.trackingNote ? `On its way. ${data.trackingNote}` : `Order ${data.orderNumber} is on its way.`,
    body: [
      pill("Shipped"),
      heading("Your order is on its way"),
      paragraph(inline`Good news, ${firstName(data.customer.name)}. ${data.store.name} has shipped order ${strong(data.orderNumber)}.`),
      progress(PROGRESS_STEPS, 2, data.store.accent),
      ...(data.trackingNote ? [callout({ title: "Delivery details from the store", body: [data.trackingNote] })] : []),
      ...deliveryAddress(data, "Delivering to"),
      ...orderItems(data),
      viewOrderButton(data),
    ],
  });
}

export function customerOrderDeliveredEmail(data: OrderEmailData) {
  return customerEmail(data, {
    subject: `Your order ${data.orderNumber} was delivered | ${data.store.name}`,
    preheader: `Order ${data.orderNumber} has been delivered. We hope you love it.`,
    body: [
      pill("Delivered", "success"),
      heading("Your order has been delivered"),
      paragraph(
        inline`Order ${strong(data.orderNumber)} from ${data.store.name} has been marked as delivered. We hope you love it.`
      ),
      progress(PROGRESS_STEPS, 3, data.store.accent),
      ...orderItems(data),
      button(`Shop ${data.store.name} again`, storeUrl(data.store), data.store.accent),
    ],
  });
}

export function customerOrderCancelledEmail(data: OrderEmailData) {
  return customerEmail(data, {
    subject: `Your order ${data.orderNumber} was cancelled | ${data.store.name}`,
    preheader: `${data.store.name} has cancelled order ${data.orderNumber}.`,
    body: [
      pill("Cancelled", "danger"),
      heading("Your order was cancelled"),
      paragraph(inline`${data.store.name} has cancelled order ${strong(data.orderNumber)}.`),
      callout({ body: [`If you already paid for this order, contact ${data.store.name} to arrange your refund.`] }),
      orderSummary(data),
      ...orderItems(data),
    ],
  });
}

export function customerOrderRefundedEmail(data: OrderEmailData) {
  return customerEmail(data, {
    subject: `Your order ${data.orderNumber} was refunded | ${data.store.name}`,
    preheader: `${data.store.name} has refunded order ${data.orderNumber}.`,
    body: [
      pill("Refunded"),
      heading("Your order was refunded"),
      // StoreHike only records the refund; the store sends the money back itself, so this
      // can't promise when or how it arrives.
      paragraph(
        inline`${data.store.name} has marked order ${strong(data.orderNumber)} as refunded. The store returns the money to you directly, so if you have questions about how or when, reply to this email to ask them.`
      ),
      details([
        ["Order number", data.orderNumber],
        ["Order total", strong(money(data, data.total))],
        ["Original payment", paymentMethodLabel[data.paymentMethod] ?? data.paymentMethod],
      ]),
      ...orderItems(data),
    ],
  });
}

/** Automatic bank transfer: the order's temporary account closed before payment arrived. */
export function customerOrderExpiredEmail(data: OrderEmailData) {
  return customerEmail(data, {
    subject: `Your order ${data.orderNumber} has expired | ${data.store.name}`,
    preheader: `We didn't receive payment for order ${data.orderNumber} in time, so it was cancelled.`,
    body: [
      pill("Expired"),
      heading("Your order has expired"),
      paragraph(
        inline`The payment window for order ${strong(data.orderNumber)} closed before we received your transfer, so the order was cancelled and the items were released. If you still want them, you can place a new order.`
      ),
      button("Visit the store", storeUrl(data.store), data.store.accent),
      callout({
        title: "Already sent the money?",
        body: [`Contact ${data.store.name} with your order number and your transfer receipt so they can sort it out.`],
      }),
      ...orderItems(data),
    ],
  });
}

// ---------------------------------------------------------------------------
// Seller order emails (StoreHike-branded)
// ---------------------------------------------------------------------------

function itemCount(data: OrderEmailData): string {
  const count = data.items.reduce((sum, item) => sum + item.quantity, 0);
  return `${count} ${count === 1 ? "item" : "items"}`;
}

function sellerOrderEmail(data: OrderEmailData, opts: { subject: string; preheader: string; intro: Part[]; next: Part }) {
  const customerRows: Row[] = [
    ["Name", data.customer.name],
    ["Phone", data.customer.phone],
  ];
  if (data.customer.email) customerRows.push(["Email", data.customer.email]);

  return renderEmail({
    subject: opts.subject,
    preheader: opts.preheader,
    header: platformHeader(),
    body: [
      ...opts.intro,
      opts.next,
      button("View order in dashboard", data.dashboardUrl),
      sectionLabel("Customer"),
      details(customerRows),
      ...deliveryAddress(data),
      ...(data.customerNote ? [sectionLabel("Note from the customer"), quote(data.customerNote)] : []),
      ...orderItems(data, "Ordered"),
    ],
    footer: platformFooter(`${SELLER_REASON} (${data.store.name})`),
  });
}

export function sellerOrderPendingEmail(data: OrderEmailData) {
  const cod = data.paymentMethod === "CASH_ON_DELIVERY";
  const method = paymentMethodLabel[data.paymentMethod] ?? data.paymentMethod;
  const amount = money(data, data.total);
  return sellerOrderEmail(data, {
    subject: `New order ${data.orderNumber} (${method.toLowerCase()}) | ${data.store.name}`,
    preheader: `${data.customer.name} ordered ${itemCount(data)} for ${amount}. Payment by ${method.toLowerCase()}.`,
    intro: [
      pill(cod ? "Cash on delivery" : "Awaiting payment", "warning"),
      heading(`New order from ${data.customer.name}`),
      amountHighlight("Order total", amount, `${itemCount(data)} · ${data.orderNumber} · ${formatDate(data.placedAt)}`),
    ],
    next: callout({
      title: "What to do next",
      body: [
        cod
          ? inline`Deliver the order and collect ${strong(amount)}, then mark it as paid in your dashboard.`
          : inline`Check your bank account for a transfer of ${strong(amount)}, then mark the order as paid in your dashboard.`,
      ],
    }),
  });
}

/** Paid by card or pooled bank transfer: the seller's first notice of this order. */
export function sellerOrderPaidEmail(data: OrderEmailData) {
  const amount = money(data, data.total);
  // Card payments go to the seller's own Paystack account and are confirmed by the buyer's
  // browser (see confirmPaystackPayment), so StoreHike can't vouch for them: the seller checks.
  const byCard = data.paymentMethod === "PAYSTACK";
  return sellerOrderEmail(data, {
    subject: `New paid order ${data.orderNumber}: ${amount} | ${data.store.name}`,
    preheader: byCard
      ? `${data.customer.name} reported a card payment of ${amount}. Check it in Paystack before you ship.`
      : `${data.customer.name} paid ${amount} for ${itemCount(data)}.`,
    intro: [
      pill("Paid", "success"),
      heading("You've made a sale"),
      amountHighlight(
        byCard ? "Card payment reported" : "Payment received",
        amount,
        `${itemCount(data)} · ${data.orderNumber} · ${paymentMethodLabel[data.paymentMethod] ?? data.paymentMethod}`
      ),
    ],
    next: byCard
      ? callout({
          tone: "warning",
          title: "Check the payment before you ship",
          body: [
            inline`Card payments go straight to your own Paystack account, so StoreHike can't confirm them for you. In your Paystack dashboard, find a successful payment of ${strong(amount)} with reference ${strong(data.orderNumber)}, then pack the order and mark it as processing.`,
          ],
        })
      : callout({
          title: "What to do next",
          body: ["Pack the order and mark it as processing, so your customer knows it's being prepared."],
        }),
  });
}

// ---------------------------------------------------------------------------
// Account emails
// ---------------------------------------------------------------------------

function platformEmail(opts: { subject: string; preheader: string; body: Part[]; reason?: string }) {
  return renderEmail({
    subject: opts.subject,
    preheader: opts.preheader,
    header: platformHeader(),
    body: opts.body,
    footer: platformFooter(opts.reason ?? ACCOUNT_REASON),
  });
}

// Matches TOKEN_TTL_MS in src/lib/email-verification.ts.
const VERIFY_LINK_LIFETIME = "24 hours";

/**
 * New seller (or new store on an existing account) just registered. Password
 * sign-ups pass verifyUrl, so confirming their address is the first step and
 * they get one email instead of a welcome plus a separate verification email.
 */
export function welcomeSellerEmail(data: { name: string | null; storeName: string; storeSlug: string; verifyUrl?: string }) {
  const nextSteps = steps([
    { title: "Add your products", body: "Photos, prices and stock. Sizes and colours work as variants.", url: `${APP_URL}/dashboard/products/new` },
    { title: "Choose how you get paid", body: "Add your bank account so customers can pay you by transfer.", url: `${APP_URL}/dashboard/settings` },
    {
      title: "Publish your store",
      body: `Add your logo and colours, then go live at ${storeUrl({ slug: data.storeSlug }).replace(/^https?:\/\//, "")}.`,
      url: `${APP_URL}/dashboard/settings`,
    },
  ]);

  const intro = data.verifyUrl
    ? [
        paragraph(inline`${strong(data.storeName)} is set up. First, confirm this is your email address. You'll need to before your store can go live.`),
        button("Verify email address", data.verifyUrl),
        paragraph(`This link expires in ${VERIFY_LINK_LIFETIME}.`, { muted: true }),
        linkFallback(data.verifyUrl),
        sectionLabel("Then, three steps to your first order"),
        nextSteps,
      ]
    : [
        paragraph(inline`${strong(data.storeName)} is set up. Three steps and you're ready to take your first order:`),
        nextSteps,
        button("Go to your dashboard", `${APP_URL}/dashboard`),
      ];

  return platformEmail({
    subject: `Welcome to StoreHike, ${firstName(data.name)}`,
    preheader: data.verifyUrl
      ? `Confirm your email to finish setting up ${data.storeName}.`
      : `${data.storeName} is ready. Here's how to take your first order.`,
    body: [
      heading(`Welcome to StoreHike, ${firstName(data.name)}`),
      ...intro,
      paragraph(inline`Stuck on anything? Write to ${strong(SUPPORT_EMAIL)} and we'll help.`, { muted: true }),
    ],
  });
}

/** Sent from the dashboard's "Resend email" button. */
export function verifyEmailEmail(data: { name: string | null; verifyUrl: string }) {
  return platformEmail({
    subject: "Verify your StoreHike email address",
    preheader: `Confirm your email address. The link expires in ${VERIFY_LINK_LIFETIME}.`,
    body: [
      heading("Confirm your email address"),
      paragraph(`Hi ${firstName(data.name)}, confirm this is your email address so you can publish your store and keep your account secure.`),
      button("Verify email address", data.verifyUrl),
      paragraph(`This link expires in ${VERIFY_LINK_LIFETIME}.`, { muted: true }),
      linkFallback(data.verifyUrl),
      callout({ body: ["Didn't ask for this? You can safely ignore this email."] }),
    ],
  });
}

export type SetupProgress = { emailVerified: boolean; hasProducts: boolean; hasPayments: boolean };

/**
 * Nudges for a store that isn't live yet, sent days 1, 3 and 7 after sign-up
 * (see src/lib/setup-reminders.ts). Ticks off what's done and points the main
 * button at the next step.
 */
export function setupReminderEmail(data: {
  name: string | null;
  storeName: string;
  storeSlug: string;
  number: number;
  isLast: boolean;
  progress: SetupProgress;
  stopUrl: string;
}) {
  const checklist = [
    {
      title: "Verify your email",
      body: "Needed before your store can go live. Use the Resend button on your dashboard for a new link.",
      url: `${APP_URL}/dashboard`,
      done: data.progress.emailVerified,
    },
    {
      title: "Add your first product",
      body: "Photos, prices and stock. Sizes and colours work as variants.",
      url: `${APP_URL}/dashboard/products/new`,
      done: data.progress.hasProducts,
    },
    {
      title: "Add your bank details",
      body: "So customers can pay you by bank transfer.",
      url: `${APP_URL}/dashboard/settings`,
      done: data.progress.hasPayments,
    },
    {
      title: "Publish your store",
      body: `Switch it live at ${storeUrl({ slug: data.storeSlug }).replace(/^https?:\/\//, "")}.`,
      url: `${APP_URL}/dashboard/settings`,
      done: false,
    },
  ];
  const doneCount = checklist.filter((step) => step.done).length;
  const next = checklist.find((step) => !step.done)!;
  const name = firstName(data.name);

  const copy =
    data.number === 1
      ? {
          subject: `Finish setting up ${data.storeName}`,
          heading: `${data.storeName} is almost ready, ${name}`,
          intro: "A few steps and customers can start ordering from you:",
        }
      : data.isLast
        ? {
            subject: `${data.storeName} isn't live yet`,
            heading: `${data.storeName} isn't live yet`,
            intro: "Your store is still waiting for you. Here's what's left:",
          }
        : {
            subject: `Pick up where you left off with ${data.storeName}`,
            heading: "Pick up where you left off",
            intro: `Hi ${name}, here's what's left before ${data.storeName} can take orders:`,
          };

  return renderEmail({
    subject: copy.subject,
    preheader: `${doneCount} of ${checklist.length} steps done. Next: ${next.title.toLowerCase()}.`,
    header: platformHeader(),
    body: [
      pill(`${doneCount} of ${checklist.length} steps done`, doneCount > 0 ? "success" : "neutral"),
      heading(copy.heading),
      paragraph(copy.intro),
      steps(checklist),
      button(next.title, next.url),
      ...(data.isLast ? [paragraph(`This is the last reminder we'll send about setting up ${data.storeName}.`, { muted: true })] : []),
      paragraph(inline`Stuck on anything? Write to ${strong(SUPPORT_EMAIL)} and we'll help.`, { muted: true }),
    ],
    footer: platformFooter(`you started setting up ${data.storeName} on StoreHike`, { label: "Stop these reminders", url: data.stopUrl }),
  });
}

export function passwordResetEmail(data: { resetUrl: string }) {
  return platformEmail({
    subject: "Reset your StoreHike password",
    preheader: "Use this link to choose a new password. It expires in 1 hour.",
    body: [
      heading("Reset your password"),
      paragraph("We received a request to reset the password for your StoreHike account. Choose a new one using the button below."),
      button("Choose a new password", data.resetUrl),
      paragraph("This link expires in 1 hour and can only be used once.", { muted: true }),
      linkFallback(data.resetUrl),
      callout({ body: ["Didn't ask for this? You can safely ignore this email. Your password won't change unless you use the link."] }),
    ],
  });
}

/** After a reset or a change from settings, so an account takeover doesn't go unnoticed. */
export function passwordChangedEmail(data: { name: string | null; changedAt: Date }) {
  return platformEmail({
    subject: "Your StoreHike password was changed",
    preheader: `Your password was changed on ${formatDateTime(data.changedAt)}.`,
    body: [
      pill("Security notice"),
      heading("Your password was changed"),
      paragraph(inline`Hi ${firstName(data.name)}, the password for your StoreHike account was changed on ${strong(formatDateTime(data.changedAt))}.`),
      paragraph("If this was you, there's nothing else to do."),
      callout({
        title: "Didn't change your password?",
        tone: "danger",
        body: [inline`Reset it right away using the button below, then let us know at ${strong(SUPPORT_EMAIL)} so we can help secure your store.`],
      }),
      button("Reset your password", `${APP_URL}/forgot-password`),
    ],
  });
}

export function staffInviteEmail(data: { storeName: string; acceptUrl: string }) {
  return platformEmail({
    subject: `You've been invited to help manage ${data.storeName} on StoreHike`,
    preheader: `Join ${data.storeName}'s team on StoreHike.`,
    reason: `someone at ${data.storeName} invited this address to their StoreHike team`,
    body: [
      heading(`Join ${data.storeName} on StoreHike`),
      paragraph(
        inline`You've been invited to help manage ${strong(data.storeName)}: products, orders and customers. Sign in or create a free StoreHike account with this email address to accept.`
      ),
      button("Accept invitation", data.acceptUrl),
      linkFallback(data.acceptUrl),
      paragraph("Not expecting this? You can ignore this email and nothing will change.", { muted: true }),
    ],
  });
}

// ---------------------------------------------------------------------------
// Billing emails
// ---------------------------------------------------------------------------

type SubscriptionEmailData = { storeName: string; planName: string };

const BILLING_URL = `${APP_URL}/dashboard/billing`;

/** A plan subscription became active, first charge or a renewal. */
export function sellerSubscriptionActiveEmail(data: SubscriptionEmailData & { currentPeriodEnd: Date | null }) {
  const rows: Row[] = [
    ["Store", data.storeName],
    ["Plan", strong(data.planName)],
    ["Status", "Active"],
  ];
  if (data.currentPeriodEnd) rows.push(["Renews on", formatDate(data.currentPeriodEnd)]);
  return platformEmail({
    subject: `You're on the ${data.planName} plan | StoreHike`,
    preheader: `Your ${data.planName} plan is active.`,
    reason: SELLER_REASON,
    body: [
      pill("Payment received", "success"),
      heading(`You're on the ${data.planName} plan`),
      paragraph(inline`Thanks for your payment. ${data.storeName} now has everything in the ${data.planName} plan.`),
      details(rows),
      button("View billing", BILLING_URL),
    ],
  });
}

export function sellerSubscriptionCanceledEmail(data: SubscriptionEmailData & { accessUntil: Date | null }) {
  return platformEmail({
    subject: `Your ${data.planName} plan was canceled | StoreHike`,
    preheader: `Your ${data.planName} plan won't renew.`,
    reason: SELLER_REASON,
    body: [
      pill("Canceled"),
      heading(`Your ${data.planName} plan was canceled`),
      paragraph(
        data.accessUntil
          ? inline`Your ${data.planName} plan for ${data.storeName} won't renew. You'll keep its features until ${strong(formatDate(data.accessUntil))}, then your store moves to the Free plan.`
          : inline`Your ${data.planName} plan for ${data.storeName} won't renew, and your store is now on the Free plan.`
      ),
      paragraph("Your products, orders and customers stay exactly where they are. You can pick a plan again whenever you like."),
      button("View plans", BILLING_URL),
    ],
  });
}

/** A renewal charge was declined, subscription just dropped to PAST_DUE (Free-tier limits apply immediately, no grace period). */
export function sellerSubscriptionPastDueEmail(data: SubscriptionEmailData) {
  return platformEmail({
    subject: `Payment failed for your ${data.planName} plan | StoreHike`,
    preheader: "Your renewal payment was declined. Update your billing to restore your plan.",
    reason: SELLER_REASON,
    body: [
      pill("Payment failed", "danger"),
      heading("We couldn't renew your plan"),
      paragraph(inline`The card on file for ${strong(data.storeName)} was declined, so the ${data.planName} plan renewal failed.`),
      callout({
        tone: "warning",
        body: ["Your store is on the Free plan's limits until this is resolved. Your products and orders are safe."],
      }),
      button("Update billing", BILLING_URL),
    ],
  });
}

/**
 * A plan's period ended with no renewal (no charge arrived, or an admin-granted period ran out),
 * found by the daily sweep in src/lib/subscription-expiry.ts rather than a Paystack event.
 */
export function sellerSubscriptionExpiredEmail(data: SubscriptionEmailData & { endedOn: Date; billed: boolean }) {
  return platformEmail({
    subject: `Your ${data.planName} plan has ended | StoreHike`,
    preheader: `${data.storeName} is now on the Free plan. Pick a plan to get your features back.`,
    reason: SELLER_REASON,
    body: [
      pill("Plan ended", "danger"),
      heading(`Your ${data.planName} plan has ended`),
      paragraph(
        data.billed
          ? inline`Your ${data.planName} plan for ${strong(data.storeName)} ended on ${strong(formatDate(data.endedOn))} and no renewal payment came through, so your store has moved to the Free plan.`
          : inline`Your ${data.planName} plan for ${strong(data.storeName)} ended on ${strong(formatDate(data.endedOn))}, so your store has moved to the Free plan.`
      ),
      callout({
        tone: "warning",
        body: ["Your products, orders and customers are safe. Paid features are off until you pick a plan again."],
      }),
      button("Choose a plan", BILLING_URL),
    ],
  });
}

// ---------------------------------------------------------------------------
// Withdrawal emails
// ---------------------------------------------------------------------------

export type WithdrawalEmailData = {
  storeName: string;
  /** Ledger balances are kept in naira. */
  amount: number;
  bankName: string | null;
  accountNumber: string | null;
  reference: string;
  requestedAt: Date;
};

const BALANCE_URL = `${APP_URL}/dashboard/balance`;

// Only the last four digits: enough to recognise the account, not enough to be useful if the email leaks.
function bankAccountLabel(data: WithdrawalEmailData): string {
  const lastFour = data.accountNumber ? `••••${data.accountNumber.slice(-4)}` : "";
  return [data.bankName, lastFour].filter(Boolean).join(" ") || "your bank account";
}

function withdrawalDetails(data: WithdrawalEmailData): Part {
  return details([
    ["Store", data.storeName],
    ["Bank account", bankAccountLabel(data)],
    ["Requested", formatDateTime(data.requestedAt)],
    ["Reference", data.reference],
  ]);
}

/** Paystack's transfer webhook confirmed a withdrawal that was still processing. */
export function sellerWithdrawalCompletedEmail(data: WithdrawalEmailData) {
  const amount = formatMoney(data.amount);
  return platformEmail({
    subject: `Your withdrawal of ${amount} has been sent | StoreHike`,
    preheader: `${amount} is on its way to ${bankAccountLabel(data)}.`,
    reason: SELLER_REASON,
    body: [
      pill("Sent", "success"),
      heading("Your withdrawal has been sent"),
      amountHighlight("Sent to your bank", amount, bankAccountLabel(data)),
      paragraph("Depending on your bank, it can take a little while to show in your account."),
      withdrawalDetails(data),
      button("View balance", BALANCE_URL),
      paragraph(inline`Didn't request this? Change your password and contact ${SUPPORT_EMAIL} right away.`, { muted: true }),
    ],
  });
}

/** The transfer failed or was reversed, and the amount was returned to the seller's balance. */
export function sellerWithdrawalFailedEmail(data: WithdrawalEmailData) {
  const amount = formatMoney(data.amount);
  return platformEmail({
    subject: `Your withdrawal of ${amount} didn't go through | StoreHike`,
    preheader: `The money is back in your StoreHike balance.`,
    reason: SELLER_REASON,
    body: [
      pill("Failed", "danger"),
      heading("Your withdrawal didn't go through"),
      paragraph(
        inline`Your withdrawal of ${strong(amount)} to ${bankAccountLabel(data)} failed, so the money has been returned to your StoreHike balance.`
      ),
      callout({
        title: "Before you try again",
        tone: "warning",
        body: [
          `Check that the bank details in Settings are correct. If they are, try again later, or contact ${SUPPORT_EMAIL} with the reference below.`,
        ],
      }),
      withdrawalDetails(data),
      button("Check bank details", `${APP_URL}/dashboard/settings`),
    ],
  });
}

// ---------------------------------------------------------------------------
// Support
// ---------------------------------------------------------------------------

/**
 * Mail sent to support@, forwarded to the team inbox. Only the header is ours: the sender's
 * message follows exactly as they wrote it, because restyling someone else's HTML breaks it.
 */
export function supportForwardEmail(email: {
  from: string;
  to: string[];
  subject: string | null;
  receivedAt: Date;
  html: string | null;
  text: string | null;
}): Email {
  const label = pill("Support email");
  const meta = details([
    ["From", email.from],
    ["To", email.to.join(", ")],
    ["Received", formatDateTime(email.receivedAt)],
  ]);
  const note = paragraph("Reply to this email to answer the sender directly.", { muted: true });
  const original = email.html ?? `<pre style="white-space:pre-wrap;font:inherit;">${escapeHtml(email.text ?? "")}</pre>`;

  return {
    subject: `[Support] ${email.subject || "(no subject)"}`,
    // A plain white page rather than the paper background: the message below was written for one.
    html: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(email.subject || "Support email")}</title></head>
<body style="margin:0;padding:24px 16px;background:${color.white};font-family:${FONT};font-size:15px;line-height:24px;color:${color.ink};">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
        <tr><td style="padding:0 0 16px;">${platformHeader().html}</td></tr>
        <tr>
          <td bgcolor="${color.white}" style="background:${color.white};border:1px solid ${color.line};border-radius:12px;padding:20px 24px 8px;">
            ${label.html}${meta.html}${note.html}
          </td>
        </tr>
      </table>
      ${sectionLabel("Original message").html}
      ${original}
</body>
</html>`,
    text: [label.text, meta.text, note.text, "---", email.text ?? ""].join("\n\n"),
  };
}

/** To the team inbox from the /contact form. */
export function supportContactEmail(data: { name: string; email: string; message: string }) {
  return renderEmail({
    // Same "[Support]" prefix as mail forwarded from support@, so both land in one inbox filter.
    subject: `[Support] Contact form: ${data.name}`,
    preheader: data.message.slice(0, 120),
    header: platformHeader(),
    body: [
      pill("Contact form"),
      heading(`Message from ${data.name}`),
      details([
        ["Name", data.name],
        ["Email", data.email],
      ]),
      sectionLabel("Message"),
      quote(data.message),
      paragraph("Reply to this email to answer them directly.", { muted: true }),
    ],
    footer: platformFooter("it was sent through the contact form on storehike.site"),
  });
}

/** To the team inbox when QStash gives up on a scheduled /api/cron/* call. */
export function scheduledJobFailedEmail(data: {
  job: string;
  url: string;
  status: number | null;
  attempts: number;
  response: string;
  failedAt: Date;
}) {
  const result = data.status ? `HTTP ${data.status}` : "No response";
  return renderEmail({
    subject: `[Alert] Scheduled job failed: ${data.job}`,
    preheader: `${data.job} failed with ${result} after ${data.attempts} ${data.attempts === 1 ? "attempt" : "attempts"}.`,
    header: platformHeader(),
    body: [
      pill("Job failed", "danger"),
      heading(`${data.job} failed`),
      paragraph("QStash couldn't run this scheduled job and has stopped retrying it. The next scheduled run will try again."),
      details([
        ["Job", data.job],
        ["Endpoint", data.url],
        ["Result", result],
        ["Attempts", String(data.attempts)],
        ["Failed at", formatDateTime(data.failedAt)],
      ]),
      ...(data.response ? [sectionLabel("Response"), quote(data.response)] : []),
      paragraph(
        "A 401 usually means CRON_SECRET in Vercel no longer matches the one the QStash schedule sends. For anything else, check the Vercel function logs. Further alerts for this job are held back for an hour.",
        { muted: true }
      ),
    ],
    footer: platformFooter("your address is in SUPPORT_FORWARD_TO"),
  });
}

/**
 * To the team: a transfer into an order's pooled bank account came in short of the total.
 * The order stays PENDING (and expires as usual), but the money sits in the platform's
 * Paystack balance, so someone has to refund the customer or settle it with the seller.
 */
export function underpaidOrderEmail(data: {
  storeName: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  expected: number;
  received: number;
  currency: string;
  reference: string;
  receivedAt: Date;
}) {
  const received = formatMoney(data.received, data.currency);
  const expected = formatMoney(data.expected, data.currency);
  return renderEmail({
    subject: `[Alert] Underpaid order ${data.orderNumber} (${data.storeName})`,
    preheader: `Received ${received} of ${expected}. The order was not marked paid.`,
    header: platformHeader(),
    body: [
      pill("Underpaid", "danger"),
      heading(`${data.orderNumber} was underpaid`),
      paragraph(
        "A bank transfer for this order came in short of the total, so it was not marked paid and the seller wasn't told to ship. The money is in the platform's Paystack balance."
      ),
      details([
        ["Store", data.storeName],
        ["Order", data.orderNumber],
        ["Customer", `${data.customerName}, ${data.customerPhone}`],
        ["Order total", expected],
        ["Received", received],
        ["Paystack reference", data.reference],
        ["Received at", formatDateTime(data.receivedAt)],
      ]),
      paragraph(
        "Refund the customer from the Paystack dashboard, or, if they pay the difference some other way, credit the seller by hand. Unless it's marked paid, the order expires as usual.",
        { muted: true }
      ),
    ],
    footer: platformFooter("your address is in SUPPORT_FORWARD_TO"),
  });
}

/**
 * Auto-reply to whoever used the contact form. It deliberately repeats nothing
 * they typed, not even their name: the address is unverified, so echoing input
 * would let anyone send their own text to a stranger from our domain.
 */
export function contactAcknowledgementEmail() {
  return platformEmail({
    subject: "We've received your message | StoreHike",
    preheader: "Thanks for getting in touch. We'll reply by email.",
    reason: "this address was used on the contact form at storehike.site",
    body: [
      heading("Thanks for getting in touch"),
      paragraph("We've received your message and a member of the StoreHike team will reply to this address as soon as we can."),
      // Sent with Reply-To support@, so a reply joins the same support thread.
      paragraph("If you need to add anything, just reply to this email."),
      paragraph("If you didn't contact us, you can ignore this email.", { muted: true }),
    ],
  });
}
