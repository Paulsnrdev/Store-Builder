import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature, verifyTransaction, deactivateDedicatedVirtualAccount, PAYSTACK_TX_PREFIX } from "@/lib/paystack";
import { creditStoreLedger, resolveWithdrawal } from "@/lib/ledger";
import { sendEmail, supportInbox } from "@/lib/email";
import {
  underpaidOrderEmail,
  sellerSubscriptionActiveEmail,
  sellerSubscriptionPastDueEmail,
  sellerWithdrawalCompletedEmail,
  sellerWithdrawalFailedEmail,
} from "@/lib/email-templates";
import { sendOrderPaidEmails } from "@/lib/order-email";
import { orderContact } from "@/lib/order-contact";
import { addCycle, cycleAmount, type Cycle } from "@/lib/billing-cycles";

export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-paystack-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = JSON.parse(rawBody);

  // A seller canceled their StoreHike plan from Paystack's own side (dashboard/support)
  // rather than through /dashboard/billing, reflect that here so we don't keep treating
  // them as an active paying subscriber.
  if (event.event === "subscription.disable") {
    await handleSubscriptionDisabledEvent(event.data ?? {});
    return NextResponse.json({ received: true });
  }

  // A renewal charge failed (declined card, insufficient funds, etc). Paystack reports
  // this as its own event rather than a "failed" status on charge.success.
  if (event.event === "invoice.payment_failed") {
    await handleFailedSubscriptionCharge(event.data ?? {});
    return NextResponse.json({ received: true });
  }

  // Final state of a seller withdrawal (see requestWithdrawal in src/lib/actions/ledger.ts),
  // reference is our own "WD-..." value, echoed back by Paystack on the transfer.
  if (event.event === "transfer.success" || event.event === "transfer.failed" || event.event === "transfer.reversed") {
    const transferReference: string | undefined = event.data?.reference;
    if (transferReference) {
      const outcome = event.event === "transfer.success" ? "success" : "failed";
      const resolved = await resolveWithdrawal(transferReference, outcome);
      if (resolved) await emailWithdrawalResult(resolved, outcome);
    }
    return NextResponse.json({ received: true });
  }

  if (event.event !== "charge.success") {
    return NextResponse.json({ received: true });
  }

  const reference: string | undefined = event.data?.reference;
  if (!reference) return NextResponse.json({ received: true });

  // Buyer order paid into a pooled Dedicated Virtual Account (seller has no Paystack account
  // of their own, see createOrderVirtualAccount in src/lib/paystack.ts). Checked first: these
  // use Paystack-generated customer codes tied to a one-time order, which never collide with
  // a StoreHike subscription's reference/customer, so there's no ambiguity with the branches
  // below.
  if (await handleDedicatedAccountCharge(event.data, reference)) {
    return NextResponse.json({ received: true });
  }

  // Our own reference for a seller's first charge on a newly picked StoreHike plan, see
  // subscribeToPlan in src/lib/actions/billing.ts. Everything needed to activate it is
  // embedded in the reference itself, so this never depends on the webhook echoing back
  // which Paystack plan the charge belongs to.
  if (reference.startsWith(`${PAYSTACK_TX_PREFIX}SUB_`)) {
    await handleNewSubscriptionCharge(event.data, reference);
    return NextResponse.json({ received: true });
  }

  // Anything else at this point is a *recurring* auto-charge Paystack triggered on its own
  // schedule for an existing subscription, using a reference it generated itself that we
  // don't control. Buyer orders never go through this webhook at all, each seller's own
  // Paystack account handles and confirms those independently of the platform.
  const handled = await handleRenewalCharge(event.data, reference);
  if (!handled) console.error(`Paystack webhook: no subscription found for reference ${reference}`);
  return NextResponse.json({ received: true });
}

/**
 * Tells the store owner how their withdrawal ended. Sent to the owner's account email rather
 * than the store's public contact address, since it's about money leaving their balance.
 */
async function emailWithdrawalResult(
  withdrawal: { storeId: string; amount: number; reference: string; requestedAt: Date },
  outcome: "success" | "failed"
): Promise<void> {
  const store = await prisma.store.findUnique({
    where: { id: withdrawal.storeId },
    select: { name: true, bankName: true, bankAccountNumber: true, user: { select: { email: true } } },
  });
  if (!store?.user.email) return;

  const data = { ...withdrawal, storeName: store.name, bankName: store.bankName, accountNumber: store.bankAccountNumber };
  await sendEmail({
    to: store.user.email,
    ...(outcome === "success" ? sellerWithdrawalCompletedEmail(data) : sellerWithdrawalFailedEmail(data)),
  });
}

/**
 * A buyer's payment into a pooled Dedicated Virtual Account. Matched back to its order via
 * the customer_code stashed on the order at checkout time, not by reference, since Paystack
 * generates its own reference for these and we don't control it. Returns whether this event
 * was actually a DVA payment (so the caller knows whether to fall through to subscription
 * handling), not whether it succeeded.
 */
async function handleDedicatedAccountCharge(data: Record<string, unknown>, reference: string): Promise<boolean> {
  const { code: customerCode } = chargeCustomer(data);
  if (!customerCode) return false;

  const order = await prisma.order.findFirst({
    where: { paystackDvaCustomerCode: customerCode, status: "PENDING" },
    include: { store: { select: { name: true, currency: true } }, customer: { select: { name: true, email: true, phone: true } } },
  });
  if (!order) return false;

  const verified = await verifyTransaction(reference);
  if (!verified || verified.status !== "success") return true;

  // The account takes any amount, so a short transfer must not count as payment: the seller
  // would be told to ship an order that wasn't paid for.
  if (verified.amount < Number(order.total)) {
    await alertUnderpaidOrder(order, verified.amount, reference);
    return true;
  }

  // Conditional, because the seller may have cancelled it (or the expiry sweep expired it)
  // since it was read, and its stock is back on sale. The money then has no order to pay for:
  // it stays in the platform balance, uncredited, for support to refund.
  const { count } = await prisma.order.updateMany({
    where: { id: order.id, status: "PENDING" },
    data: { status: "PAID", paidAt: new Date(), paystackReference: reference },
  });
  if (count === 0) {
    console.error(`Paystack webhook: ${reference} paid order ${order.orderNumber} after it stopped being pending; refund the customer`);
    return true;
  }

  const creditResult = await creditStoreLedger({ storeId: order.storeId, orderId: order.id, amount: verified.amount, reference });
  if (!creditResult.ok) console.error(`Paystack webhook: failed to credit ledger for order ${order.id}: ${creditResult.error}`);

  if (order.paystackDvaAccountId) await deactivateDedicatedVirtualAccount(order.paystackDvaAccountId);

  await sendOrderPaidEmails(order.id);

  return true;
}

async function alertUnderpaidOrder(
  order: Parameters<typeof orderContact>[0] & {
    orderNumber: string;
    total: { toString(): string };
    store: { name: string; currency: string };
  },
  received: number,
  reference: string
): Promise<void> {
  console.error(`Paystack webhook: order ${order.orderNumber} underpaid (${received} of ${order.total}), reference ${reference}`);
  const to = supportInbox();
  if (to.length === 0) return;
  await sendEmail({
    to,
    ...underpaidOrderEmail({
      storeName: order.store.name,
      orderNumber: order.orderNumber,
      customerName: orderContact(order).name,
      customerPhone: orderContact(order).phone,
      expected: Number(order.total),
      received,
      currency: order.store.currency,
      reference,
      receivedAt: new Date(),
    }),
  });
}

function chargeCustomer(data: Record<string, unknown>): { code: string | undefined; email: string | undefined } {
  const customer = data.customer as { customer_code?: string; email?: string } | undefined;
  return { code: customer?.customer_code, email: customer?.email };
}

async function logSubscriptionPaymentAndNotify(
  subscription: { id: string; currentPeriodEnd: Date | null; plan: { name: string }; store: { name: string; email: string | null } },
  reference: string,
  verified: { amount: number; currency: string }
) {
  await prisma.subscriptionPayment.create({
    data: { subscriptionId: subscription.id, txRef: reference, amount: verified.amount, currency: verified.currency, status: "successful" },
  });

  if (subscription.store.email) {
    await sendEmail({
      to: subscription.store.email,
      ...sellerSubscriptionActiveEmail({
        storeName: subscription.store.name,
        planName: subscription.plan.name,
        currentPeriodEnd: subscription.currentPeriodEnd,
      }),
    });
  }
}

/** The first charge for a plan a seller just picked on /dashboard/billing, reference is SH-SUB_<storeId>_<planSlug>_<cycle>_<ts>. */
async function handleNewSubscriptionCharge(data: Record<string, unknown>, reference: string) {
  // Idempotent: a replayed webhook delivery for a charge we've already logged is a no-op.
  if (await prisma.subscriptionPayment.findUnique({ where: { txRef: reference } })) return;

  const verified = await verifyTransaction(reference);
  if (!verified || verified.status !== "success") return;

  // Splitting on "_" skips index 0 (the "SH-SUB" prefix token) regardless of exactly what
  // it contains, so this is unaffected by the "SH-" routing prefix.
  const [, storeId, planSlug, cycleRaw] = reference.split("_");
  const cycle = cycleRaw as Cycle;
  const { code: customerCode } = chargeCustomer(data);

  const plan = await prisma.plan.findUnique({ where: { slug: planSlug } });
  if (!plan) return;

  // subscribeToPlan charges exactly this amount; anything less wasn't started by us.
  const expectedAmount = cycleAmount(Number(plan.monthlyPrice), cycle);
  if (verified.amount < expectedAmount) {
    console.error(`Paystack webhook: plan charge ${reference} paid ${verified.amount}, expected ${expectedAmount}`);
    return;
  }

  const subscription = await prisma.subscription.upsert({
    where: { storeId },
    update: {
      planId: plan.id,
      interval: cycle,
      status: "ACTIVE",
      currentPeriodEnd: addCycle(new Date(), cycle),
      canceledAt: null,
      paystackCustomerCode: customerCode,
    },
    create: {
      storeId,
      planId: plan.id,
      interval: cycle,
      status: "ACTIVE",
      currentPeriodEnd: addCycle(new Date(), cycle),
      paystackCustomerCode: customerCode,
    },
    include: { plan: true, store: true },
  });

  await logSubscriptionPaymentAndNotify(subscription, reference, verified);
}

/**
 * A recurring auto-charge Paystack triggered on its own schedule, using a reference we
 * don't control. Matched by Paystack's own customer code (captured at first charge) with
 * an email fallback, then sanity-checked against the subscribed plan's price before being
 * trusted. Returns whether a matching subscription was found and updated.
 *
 * NOTE: this path could not be exercised against a real Paystack renewal from this
 * environment, verify with a real test subscription before relying on it in production.
 */
async function handleRenewalCharge(data: Record<string, unknown>, reference: string): Promise<boolean> {
  const { code: customerCode, email: customerEmail } = chargeCustomer(data);
  if (!customerCode && !customerEmail) return false;

  if (await prisma.subscriptionPayment.findUnique({ where: { txRef: reference } })) return true;

  const verified = await verifyTransaction(reference);
  if (!verified || verified.status !== "success") return false;

  const existing = await prisma.subscription.findFirst({
    where: {
      OR: [...(customerCode ? [{ paystackCustomerCode: customerCode }] : []), ...(customerEmail ? [{ store: { email: customerEmail } }] : [])],
    },
    include: { plan: true, store: true },
  });
  if (!existing) return false;

  const expectedAmount = cycleAmount(Number(existing.plan.monthlyPrice), existing.interval as Cycle);
  // Allow some slack for rounding, but this should be close to what the plan+cycle costs.
  if (verified.amount < expectedAmount * 0.9) return false;

  const subscription = await prisma.subscription.update({
    where: { id: existing.id },
    data: {
      status: "ACTIVE",
      currentPeriodEnd: addCycle(new Date(), existing.interval as Cycle),
      canceledAt: null,
      paystackCustomerCode: customerCode ?? existing.paystackCustomerCode,
    },
    include: { plan: true, store: true },
  });

  await logSubscriptionPaymentAndNotify(subscription, reference, verified);
  return true;
}

/**
 * A renewal charge failed (declined card, insufficient funds, etc). Marks the matching
 * subscription PAST_DUE, which immediately reverts the store to Free's product limit
 * (see isSubscriptionEntitled in src/lib/plan-limits.ts) until a charge succeeds again,
 * no grace period.
 *
 * NOTE: this path could not be exercised against a real Paystack invoice.payment_failed
 * event from this environment, the exact payload shape (customer/subscription nesting)
 * should be confirmed against a real test event before relying on it in production.
 */
async function handleFailedSubscriptionCharge(data: Record<string, unknown>) {
  const subscriptionData = data.subscription as { customer?: { customer_code?: string; email?: string } } | undefined;
  const customer = (data.customer ?? subscriptionData?.customer) as { customer_code?: string; email?: string } | undefined;
  const customerCode = customer?.customer_code;
  const customerEmail = customer?.email;
  if (!customerCode && !customerEmail) return;

  const existing = await prisma.subscription.findFirst({
    where: {
      status: "ACTIVE",
      OR: [...(customerCode ? [{ paystackCustomerCode: customerCode }] : []), ...(customerEmail ? [{ store: { email: customerEmail } }] : [])],
    },
    include: { plan: true, store: true },
  });
  if (!existing) return;

  await prisma.subscription.update({ where: { id: existing.id }, data: { status: "PAST_DUE" } });

  if (existing.store.email) {
    await sendEmail({
      to: existing.store.email,
      ...sellerSubscriptionPastDueEmail({
        storeName: existing.store.name,
        planName: existing.plan.name,
      }),
    });
  }
}

/** Paystack's subscription.disable event, identifies the plan by data.plan.plan_code and the customer by email. */
async function handleSubscriptionDisabledEvent(data: Record<string, unknown>) {
  const planCode = (data.plan as { plan_code?: string } | undefined)?.plan_code;
  const customerEmail = (data.customer as { email?: string } | undefined)?.email;
  if (!planCode) return;

  const plan = await prisma.plan.findFirst({
    where: {
      OR: [
        { paystackMonthlyPlanCode: planCode },
        { paystackBiannualPlanCode: planCode },
        { paystackAnnualPlanCode: planCode },
      ],
    },
  });
  if (!plan) return;

  const existing = await prisma.subscription.findFirst({
    where: {
      planId: plan.id,
      status: { not: "CANCELED" },
      ...(customerEmail ? { store: { email: customerEmail } } : {}),
    },
  });
  if (!existing) return;

  await prisma.subscription.update({ where: { id: existing.id }, data: { status: "CANCELED", canceledAt: new Date() } });
}
