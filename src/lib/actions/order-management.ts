"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentStore } from "@/lib/store";
import { restoreStock } from "@/lib/inventory";
import { deactivateDedicatedVirtualAccount } from "@/lib/paystack";
import { sendEmail } from "@/lib/email";
import type { Email } from "@/lib/email-layout";
import type { OrderStatus } from "@/generated/prisma/client";
import { getOrderEmailData, type OrderEmailData } from "@/lib/order-email";
import {
  customerOrderPaidEmail,
  customerOrderProcessingEmail,
  customerOrderShippedEmail,
  customerOrderDeliveredEmail,
  customerOrderCancelledEmail,
  customerOrderRefundedEmail,
} from "@/lib/email-templates";

type ActionResult = { ok: true } | { ok: false; error: string };

async function loadOwnedOrder(orderId: string, storeId: string) {
  return prisma.order.findFirst({ where: { id: orderId, storeId }, include: { items: true } });
}

/** Called after the status change is saved, so the email shows the order as it now stands. */
async function emailCustomer(orderId: string, template: (data: OrderEmailData) => Email) {
  const data = await getOrderEmailData(orderId);
  if (data?.customer.email) {
    await sendEmail({ to: data.customer.email, ...template(data), replyTo: data.store.email });
  }
}

const CHANGED_ELSEWHERE = "This order was just updated. Refresh the page and try again.";

/**
 * Ends an order and puts its stock back, but only if its status is still what was read: a
 * double click, a second staff member or the expiry sweep may have ended it already, and
 * restoring stock twice would let the store sell items it doesn't have.
 */
async function endOrderRestoringStock(
  order: { id: string; status: OrderStatus; items: { productId: string | null; variantId: string | null; quantity: number }[] },
  status: "CANCELLED" | "REFUNDED"
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({ where: { id: order.id, status: order.status }, data: { status } });
    if (count === 0) return false;
    await restoreStock(tx, order.items);
    return true;
  });
}

function revalidateOrder(orderId: string) {
  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${orderId}`);
  revalidatePath("/dashboard");
}

/** Bank transfer / cash on delivery orders only, Paystack orders are confirmed automatically by the checkout widget's callback. */
export async function markOrderPaid(orderId: string): Promise<ActionResult> {
  const store = await getCurrentStore();
  const order = await loadOwnedOrder(orderId, store.id);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.paymentMethod === "PAYSTACK") return { ok: false, error: "Paystack orders are confirmed automatically." };
  if (order.status !== "PENDING") return { ok: false, error: "Only pending orders can be marked as paid." };

  await prisma.order.update({ where: { id: order.id }, data: { status: "PAID", paidAt: new Date() } });
  await emailCustomer(order.id, customerOrderPaidEmail);
  revalidateOrder(orderId);
  return { ok: true };
}

export async function markOrderProcessing(orderId: string): Promise<ActionResult> {
  const store = await getCurrentStore();
  const order = await loadOwnedOrder(orderId, store.id);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status !== "PAID") return { ok: false, error: "Only paid orders can move to processing." };

  await prisma.order.update({ where: { id: order.id }, data: { status: "PROCESSING" } });
  await emailCustomer(order.id, customerOrderProcessingEmail);
  revalidateOrder(orderId);
  return { ok: true };
}

export async function markOrderShipped(orderId: string, trackingNote?: string): Promise<ActionResult> {
  const store = await getCurrentStore();
  const order = await loadOwnedOrder(orderId, store.id);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status !== "PROCESSING" && order.status !== "PAID") {
    return { ok: false, error: "Only paid or processing orders can be marked as shipped." };
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { status: "SHIPPED", shippedAt: new Date(), trackingNote: trackingNote?.trim() || null },
  });
  await emailCustomer(order.id, customerOrderShippedEmail);
  revalidateOrder(orderId);
  return { ok: true };
}

export async function markOrderDelivered(orderId: string): Promise<ActionResult> {
  const store = await getCurrentStore();
  const order = await loadOwnedOrder(orderId, store.id);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status !== "SHIPPED") return { ok: false, error: "Only shipped orders can be marked as delivered." };

  await prisma.order.update({ where: { id: order.id }, data: { status: "DELIVERED", deliveredAt: new Date() } });
  await emailCustomer(order.id, customerOrderDeliveredEmail);
  revalidateOrder(orderId);
  return { ok: true };
}

/** Restores reserved stock, allowed any time before the order is delivered or has already ended. */
export async function cancelOrder(orderId: string): Promise<ActionResult> {
  const store = await getCurrentStore();
  const order = await loadOwnedOrder(orderId, store.id);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status === "DELIVERED" || order.status === "CANCELLED" || order.status === "REFUNDED" || order.status === "EXPIRED") {
    return { ok: false, error: `Cannot cancel an order that is already ${order.status.toLowerCase()}.` };
  }

  if (!(await endOrderRestoringStock(order, "CANCELLED"))) return { ok: false, error: CHANGED_ELSEWHERE };
  // Close the order's pooled bank account so a late transfer is refused at the bank rather
  // than arriving for an order that no longer exists.
  if (order.status === "PENDING" && order.paystackDvaAccountId) {
    await deactivateDedicatedVirtualAccount(order.paystackDvaAccountId);
  }
  await emailCustomer(order.id, customerOrderCancelledEmail);
  revalidateOrder(orderId);
  return { ok: true };
}

/** For paid orders after the fact (e.g. a delivered or shipped order the customer returned). Also restores stock. */
export async function refundOrder(orderId: string): Promise<ActionResult> {
  const store = await getCurrentStore();
  const order = await loadOwnedOrder(orderId, store.id);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status === "PENDING" || order.status === "CANCELLED" || order.status === "REFUNDED" || order.status === "EXPIRED") {
    return { ok: false, error: `Cannot refund an order that is ${order.status.toLowerCase()}.` };
  }

  if (!(await endOrderRestoringStock(order, "REFUNDED"))) return { ok: false, error: CHANGED_ELSEWHERE };
  await emailCustomer(order.id, customerOrderRefundedEmail);
  revalidateOrder(orderId);
  return { ok: true };
}
