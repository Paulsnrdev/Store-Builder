"use server";

import { prisma } from "@/lib/prisma";
import { priceCartItems, type CartItemRequest } from "@/lib/order-pricing";
import { reserveStock, InsufficientStockError } from "@/lib/inventory";
import { validateDiscountCode } from "@/lib/discounts";
import { randomOrderNumber } from "@/lib/order-number";
import { sendEmail } from "@/lib/email";
import { customerOrderPendingEmail, sellerOrderPendingEmail } from "@/lib/email-templates";
import { getOrderEmailData } from "@/lib/order-email";
import { hasFeature } from "@/lib/plan-features";
import { createOrderVirtualAccount, createSubaccount } from "@/lib/paystack";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { placeOrderSchema } from "@/lib/checkout-input";
import type { Store } from "@/generated/prisma/client";

const DVA_EXPIRY_MINUTES = 30;

/**
 * Lazily creates and caches a Paystack subaccount for a store, purely so its pooled DVAs can
 * be branded with the store's name instead of the platform's, see the note on
 * createOrderVirtualAccount for why this needs live verification before being fully trusted.
 * Returns null (not an error) if the store hasn't verified a bank account yet, checkout
 * still proceeds, just without the custom naming, same as before this existed.
 */
async function getOrCreateStoreSubaccount(store: Store): Promise<string | null> {
  if (store.paystackSubaccountCode) return store.paystackSubaccountCode;
  if (!store.bankAccountVerified || !store.bankCode || !store.bankAccountNumber) return null;

  const result = await createSubaccount({
    businessName: store.name,
    bankCode: store.bankCode,
    accountNumber: store.bankAccountNumber,
  });
  if (!result.ok) {
    console.error(`getOrCreateStoreSubaccount: failed for store ${store.id}:`, result.error);
    return null;
  }

  await prisma.store.update({ where: { id: store.id }, data: { paystackSubaccountCode: result.subaccountCode } });
  return result.subaccountCode;
}

type PlaceOrderInput = {
  storeId: string;
  items: CartItemRequest[];
  customer: { name: string; phone: string; email?: string };
  shippingAddress: { address: string; state: string };
  paymentMethod: "PAYSTACK" | "BANK_TRANSFER" | "CASH_ON_DELIVERY";
  discountCode?: string;
  customerNote?: string;
};

type PlaceOrderResult =
  | {
      ok: true;
      orderId: string;
      orderNumber: string;
      paystack?: { publicKey: string; amount: number; reference: string };
      bankTransfer?: { accountNumber: string; bankName: string; amount: number; expiresAt: string };
    }
  | { ok: false; error: string };

export async function placeOrder(raw: PlaceOrderInput): Promise<PlaceOrderResult> {
  const parsed = placeOrderSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your details and try again." };
  const input = parsed.data;

  if (!(await checkRateLimit("checkout", await clientIp()))) {
    return { ok: false, error: "Too many orders from your connection. Please wait a few minutes and try again." };
  }
  if (input.customer.email && !(await checkRateLimit("checkoutEmail", input.customer.email))) {
    return { ok: false, error: "Too many orders for this email address. Please try again later." };
  }

  const store = await prisma.store.findFirst({
    where: { id: input.storeId, isPublished: true, isSuspended: false },
    include: { subscription: { include: { plan: true } } },
  });
  if (!store) return { ok: false, error: "Store not found." };

  if (input.paymentMethod === "PAYSTACK" && !hasFeature(store.subscription, "CARD_PAYMENTS")) {
    return { ok: false, error: "Card payments aren't available for this store yet." };
  }
  if (input.paymentMethod === "PAYSTACK" && !store.paystackPublicKey) {
    return { ok: false, error: "Card payments aren't set up for this store yet." };
  }

  const productIds = [...new Set(input.items.map((i) => i.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, storeId: store.id },
    include: { variants: true },
  });
  const productMap = new Map(
    products.map((p) => [
      p.id,
      {
        id: p.id,
        name: p.name,
        price: Number(p.price),
        isActive: p.isActive,
        trackInventory: p.trackInventory,
        stockQuantity: p.stockQuantity,
        variants: p.variants.map((v) => ({ id: v.id, name: v.name, price: v.price ? Number(v.price) : null, stockQuantity: v.stockQuantity })),
      },
    ])
  );

  const priced = priceCartItems(input.items, productMap);
  if (!priced.ok) return { ok: false, error: priced.error };

  // Shipping cost is recomputed server-side from the store's zones, never trust a client-supplied amount.
  const zone = await prisma.shippingZone.findFirst({ where: { storeId: store.id, states: { has: input.shippingAddress.state } } });
  const shippingCost = zone ? (zone.freeAbove && priced.subtotal >= Number(zone.freeAbove) ? 0 : Number(zone.rate)) : 0;

  let discountAmount = 0;
  let discountId: string | null = null;
  let discountCode: string | null = null;
  if (input.discountCode) {
    const discountResult = await validateDiscountCode(store.id, input.discountCode, priced.subtotal);
    if (!discountResult.ok) return { ok: false, error: discountResult.error };
    discountAmount = discountResult.amount;
    discountId = discountResult.discountId;
    discountCode = discountResult.code;
  }

  const total = Math.max(priced.subtotal + shippingCost - discountAmount, 0);

  try {
    const order = await prisma.$transaction(async (tx) => {
      await reserveStock(tx, priced.lineItems);

      const customer = await tx.customer.upsert({
        where: { storeId_phone: { storeId: store.id, phone: input.customer.phone } },
        update: { name: input.customer.name, email: input.customer.email },
        create: { storeId: store.id, name: input.customer.name, phone: input.customer.phone, email: input.customer.email },
      });

      let orderNumber = randomOrderNumber();
      for (let attempt = 0; attempt < 5; attempt++) {
        const clash = await tx.order.findFirst({ where: { storeId: store.id, orderNumber } });
        if (!clash) break;
        orderNumber = randomOrderNumber();
      }

      const created = await tx.order.create({
        data: {
          storeId: store.id,
          customerId: customer.id,
          customerName: input.customer.name,
          customerEmail: input.customer.email ?? null,
          orderNumber,
          status: "PENDING",
          subtotal: priced.subtotal,
          shippingCost,
          discount: discountAmount,
          discountCode,
          total,
          paymentMethod: input.paymentMethod,
          shippingAddress: input.shippingAddress,
          customerNote: input.customerNote,
          items: {
            create: priced.lineItems.map((item) => ({
              productId: item.productId,
              variantId: item.variantId,
              productName: item.productName,
              variantName: item.variantName,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              total: item.total,
            })),
          },
        },
      });

      if (discountId) {
        await tx.discount.update({ where: { id: discountId }, data: { usageCount: { increment: 1 } } });
      }

      return created;
    });

    // Card checkout happens entirely client-side against the seller's own
    // Paystack account (their public key, passed straight through to the
    // browser widget), StoreHike's server never calls Paystack for this.
    // "Pending" emails don't apply here; the buyer/seller "paid" emails go out
    // once the widget's callback confirms payment (see confirmPaystackPayment
    // in src/lib/actions/order-status.ts).
    if (input.paymentMethod === "PAYSTACK") {
      return {
        ok: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
        paystack: { publicKey: store.paystackPublicKey!, amount: total, reference: order.orderNumber },
      };
    }

    // Pooled bank transfer: the seller has no Paystack account of their own, so a fresh
    // Dedicated Virtual Account is created for this order alone (30-min expiry, see the
    // cron sweep) and payment is confirmed automatically via webhook, no seller action
    // needed. Falls back to the static "seller's own account" flow below on any failure,
    // same trade-off as the original Flutterwave version of this feature.
    if (input.paymentMethod === "BANK_TRANSFER" && hasFeature(store.subscription, "AUTO_BANK_TRANSFER")) {
      const subaccountCode = await getOrCreateStoreSubaccount(store);
      const dva = await createOrderVirtualAccount({
        email: input.customer.email || `${input.customer.phone.replace(/[^\d]/g, "")}@guest.storehike.ng`,
        name: input.customer.name,
        phone: input.customer.phone,
        subaccountCode,
      });

      if (dva.ok) {
        const expiresAt = new Date(Date.now() + DVA_EXPIRY_MINUTES * 60 * 1000);
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paystackDvaCustomerCode: dva.customerCode,
            paystackDvaAccountId: dva.accountId,
            paystackDvaAccountNumber: dva.accountNumber,
            paystackDvaBankName: dva.bankName,
            expiresAt,
          },
        });

        // The account details otherwise live only on the checkout screen. The seller isn't
        // emailed yet: most of these orders confirm themselves or expire within 30 minutes,
        // and the "new paid order" email follows payment.
        if (input.customer.email) {
          const emailData = await getOrderEmailData(order.id);
          if (emailData) {
            await sendEmail({ to: input.customer.email, ...customerOrderPendingEmail(emailData), replyTo: store.email });
          }
        }

        return {
          ok: true,
          orderId: order.id,
          orderNumber: order.orderNumber,
          bankTransfer: { accountNumber: dva.accountNumber, bankName: dva.bankName, amount: total, expiresAt: expiresAt.toISOString() },
        };
      }

      console.error("placeOrder: DVA creation failed, falling back to static bank transfer:", dva.error);
    }

    // Bank transfer (seller's own static account) / cash on delivery: order is
    // PENDING until the seller confirms manually. The customer email carries the
    // bank details or the amount to have ready for the courier.
    const emailData = await getOrderEmailData(order.id);
    if (emailData && store.email) {
      await sendEmail({ to: store.email, ...sellerOrderPendingEmail(emailData) });
    }
    if (emailData && input.customer.email) {
      await sendEmail({ to: input.customer.email, ...customerOrderPendingEmail(emailData), replyTo: store.email });
    }

    return { ok: true, orderId: order.id, orderNumber: order.orderNumber };
  } catch (err) {
    if (err instanceof InsufficientStockError) {
      return { ok: false, error: err.message };
    }
    console.error("Order creation failed:", err);
    return { ok: false, error: "Something went wrong placing your order. Please try again." };
  }
}
