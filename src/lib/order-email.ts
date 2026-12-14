import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { customerOrderPaidEmail, sellerOrderPaidEmail } from "@/lib/email-templates";
import { parseTheme } from "@/lib/theme";
import { APP_URL, safeColor, storeUrl, type StoreBrand } from "@/lib/email-layout";

export type OrderEmailData = {
  store: StoreBrand & {
    // The seller's own static account, shown to bank-transfer customers while payment is pending.
    bank: { bankName: string; accountNumber: string; accountName: string } | null;
  };
  orderNumber: string;
  status: string;
  placedAt: Date;
  currency: string;
  customer: { name: string; email: string | null; phone: string };
  items: {
    productName: string;
    variantName: string | null;
    quantity: number;
    unitPrice: number;
    total: number;
    imageUrl: string | null;
  }[];
  subtotal: number;
  shippingCost: number;
  discount: number;
  discountCode: string | null;
  total: number;
  paymentMethod: string;
  /** Automatic bank transfer: the temporary account created for this order alone. */
  transferAccount: { bankName: string; accountNumber: string; expiresAt: Date } | null;
  shippingAddress: { address: string; state: string } | null;
  customerNote: string | null;
  trackingNote: string | null;
  /** Public order status page for the customer. */
  orderUrl: string;
  /** The order in the seller's dashboard. */
  dashboardUrl: string;
};

/**
 * Everything an order email shows, read fresh from the database so the email
 * matches what was actually saved (status, tracking note, totals), whatever
 * the caller happened to have in memory.
 */
export async function getOrderEmailData(orderId: string): Promise<OrderEmailData | null> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      store: true,
      customer: true,
      items: {
        include: { product: { select: { images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 } } } },
      },
    },
  });
  if (!order) return null;

  const { store } = order;
  const address = order.shippingAddress as { address?: string; state?: string } | null;

  return {
    store: {
      name: store.name,
      slug: store.slug,
      logoUrl: store.logoUrl,
      accent: safeColor(parseTheme(store.theme).color),
      email: store.email,
      phone: store.phone,
      whatsappNumber: store.whatsappNumber,
      bank:
        store.bankName && store.bankAccountNumber
          ? { bankName: store.bankName, accountNumber: store.bankAccountNumber, accountName: store.bankAccountName ?? store.name }
          : null,
    },
    orderNumber: order.orderNumber,
    status: order.status,
    placedAt: order.createdAt,
    currency: store.currency,
    customer: { name: order.customer.name, email: order.customer.email, phone: order.customer.phone },
    items: order.items.map((item) => ({
      productName: item.productName,
      variantName: item.variantName,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      total: Number(item.total),
      // The product may since have been deleted (productId is SetNull) or have no photos.
      imageUrl: item.product?.images[0]?.url ?? null,
    })),
    subtotal: Number(order.subtotal),
    shippingCost: Number(order.shippingCost),
    discount: Number(order.discount),
    discountCode: order.discountCode,
    total: Number(order.total),
    paymentMethod: order.paymentMethod,
    transferAccount:
      order.paystackDvaAccountNumber && order.paystackDvaBankName && order.expiresAt
        ? { bankName: order.paystackDvaBankName, accountNumber: order.paystackDvaAccountNumber, expiresAt: order.expiresAt }
        : null,
    shippingAddress: address?.address ? { address: address.address, state: address.state ?? "" } : null,
    customerNote: order.customerNote,
    trackingNote: order.trackingNote,
    orderUrl: `${storeUrl(store)}/order/${encodeURIComponent(order.orderNumber)}`,
    dashboardUrl: `${APP_URL}/dashboard/orders/${order.id}`,
  };
}

/**
 * The seller's "new paid order" and the customer's receipt. Shared by every path
 * that confirms a payment automatically (Paystack callback, bank-transfer webhook).
 */
export async function sendOrderPaidEmails(orderId: string): Promise<void> {
  const data = await getOrderEmailData(orderId);
  if (!data) return;
  if (data.store.email) await sendEmail({ to: data.store.email, ...sellerOrderPaidEmail(data) });
  if (data.customer.email) await sendEmail({ to: data.customer.email, ...customerOrderPaidEmail(data), replyTo: data.store.email });
}
