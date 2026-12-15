import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentStore } from "@/lib/store";
import { whatsappLink } from "@/lib/whatsapp";
import { orderStatusLabel, orderStatusClass, paymentMethodLabel } from "@/lib/order-status-display";
import { OrderActions } from "@/components/dashboard/order-actions";
import { OrderTimeline } from "@/components/dashboard/order-timeline";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { hasFeature } from "@/lib/plan-features";
import { orderContact } from "@/lib/order-contact";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const store = await getCurrentStore();
  const { id } = await params;

  const canMessageWhatsApp = hasFeature(store.subscription, "WHATSAPP_MESSAGING");
  const canPrintInvoice = hasFeature(store.subscription, "PRINTABLE_INVOICES");

  const order = await prisma.order.findFirst({
    where: { id, storeId: store.id },
    include: { items: true, customer: true },
  });
  if (!order) notFound();
  const contact = orderContact(order);

  const shippingAddress = order.shippingAddress as { address: string; state: string };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/dashboard/orders" className="text-sm text-stone-500 hover:underline">
            ← Orders
          </Link>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-[1.75rem]">{order.orderNumber}</h1>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge tone={`${orderStatusClass[order.status]} px-3 py-1 text-sm`}>{orderStatusLabel[order.status]}</StatusBadge>
          {canPrintInvoice && (
            <Button href={`/dashboard/orders/${order.id}/print`} target="_blank" variant="secondary" size="sm">
              Print invoice
            </Button>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-sm font-semibold text-stone-900">Customer</h2>
          <p className="mt-2 text-sm text-stone-700">{contact.name}</p>
          <p className="text-sm text-stone-500">{contact.phone}</p>
          {contact.email && <p className="text-sm text-stone-500">{contact.email}</p>}
          {canMessageWhatsApp && (
            <Link
              href={whatsappLink(contact.phone, `Hi ${contact.name}, this is regarding your order ${order.orderNumber} (status: ${orderStatusLabel[order.status]}).`)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white"
            >
              Message on WhatsApp
            </Link>
          )}
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-stone-900">Shipping address</h2>
          <p className="mt-2 text-sm text-stone-700">{shippingAddress.address}</p>
          <p className="text-sm text-stone-500">{shippingAddress.state} State</p>
          {order.customerNote && (
            <>
              <h2 className="mt-3 text-sm font-semibold text-stone-900">Note from customer</h2>
              <p className="mt-1 text-sm text-stone-500">{order.customerNote}</p>
            </>
          )}
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-stone-900">Payment</h2>
          <p className="mt-2 text-sm text-stone-700">{paymentMethodLabel[order.paymentMethod]}</p>
          {order.paystackReference && <p className="text-xs text-stone-400">Ref: {order.paystackReference}</p>}
          {/* Card payments are reported by the buyer's browser (confirmPaystackPayment), not verified by us. */}
          {order.paymentMethod === "PAYSTACK" && (order.status === "PAID" || order.status === "PROCESSING") && (
            <p className="mt-3 rounded-md bg-amber-50 p-3 text-xs text-amber-800">
              Before you ship, check your Paystack dashboard for a successful payment of ₦{Number(order.total).toLocaleString()}{" "}
              with reference {order.orderNumber}. Card payments go straight to your Paystack account, so StoreHike can&apos;t
              confirm them for you.
            </p>
          )}
          {order.trackingNote && (
            <>
              <h2 className="mt-3 text-sm font-semibold text-stone-900">Tracking note</h2>
              <p className="mt-1 text-sm text-stone-500">{order.trackingNote}</p>
            </>
          )}
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-stone-900">Status timeline</h2>
          <div className="mt-3">
            <OrderTimeline
              status={order.status}
              createdAt={order.createdAt}
              paidAt={order.paidAt}
              shippedAt={order.shippedAt}
              deliveredAt={order.deliveredAt}
              updatedAt={order.updatedAt}
            />
          </div>
        </Card>
      </div>

      <div className="mt-4">
        <OrderActions orderId={order.id} status={order.status} paymentMethod={order.paymentMethod} />
      </div>

      <Card className="mt-4">
        <h2 className="text-sm font-semibold text-stone-900">Items</h2>
        <div className="mt-2 divide-y divide-stone-100">
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between py-2 text-sm">
              <span className="text-stone-700">
                {item.productName}
                {item.variantName ? ` (${item.variantName})` : ""} × {item.quantity}
              </span>
              <span className="text-stone-900">₦{Number(item.total).toLocaleString()}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 space-y-1 border-t border-stone-100 pt-3 text-sm">
          <div className="flex justify-between text-stone-500">
            <span>Subtotal</span>
            <span>₦{Number(order.subtotal).toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-stone-500">
            <span>Shipping</span>
            <span>₦{Number(order.shippingCost).toLocaleString()}</span>
          </div>
          {Number(order.discount) > 0 && (
            <div className="flex justify-between text-stone-500">
              <span>Discount {order.discountCode ? `(${order.discountCode})` : ""}</span>
              <span>−₦{Number(order.discount).toLocaleString()}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-semibold text-stone-900">
            <span>Total</span>
            <span>₦{Number(order.total).toLocaleString()}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
