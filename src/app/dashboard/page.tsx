import Link from "next/link";
import { ShoppingBag, TrendingUp, Clock, Plus, ArrowUpRight } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentStore, requireSession } from "@/lib/store";
import { hasPaymentMethod, setupSteps } from "@/lib/store-setup";
import { SetupNotice } from "@/components/dashboard/setup-notice";
import { getStockStatus } from "@/lib/inventory-status";
import { orderStatusLabel, orderStatusClass } from "@/lib/order-status-display";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { StatTile } from "@/components/dashboard/stat-tile";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { formatNaira } from "@/lib/format";
import { orderContact } from "@/lib/order-contact";

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default async function DashboardHomePage() {
  const session = await requireSession();
  const store = await getCurrentStore();

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const chartStart = new Date(startOfToday);
  chartStart.setDate(chartStart.getDate() - 29);

  const actionableWhere: Prisma.OrderWhereInput = { storeId: store.id, status: { in: ["PENDING", "PAID"] } };

  const [todayOrdersCount, monthRevenueOrders, actionableCount, pendingOrders, chartOrders, products] = await Promise.all([
    prisma.order.count({ where: { storeId: store.id, createdAt: { gte: startOfToday } } }),
    prisma.order.findMany({
      where: { storeId: store.id, paidAt: { gte: startOfMonth } },
      select: { total: true },
    }),
    // Counted separately: the list below is capped at 8, so its length can't be the total.
    prisma.order.count({ where: actionableWhere }),
    prisma.order.findMany({
      where: actionableWhere,
      include: { customer: true },
      orderBy: { createdAt: "asc" },
      take: 8,
    }),
    prisma.order.findMany({
      where: { storeId: store.id, paidAt: { gte: chartStart } },
      select: { paidAt: true, total: true },
    }),
    prisma.product.findMany({
      where: { storeId: store.id },
      include: { variants: { select: { stockQuantity: true } } },
    }),
  ]);

  const revenueThisMonth = monthRevenueOrders.reduce((sum, o) => sum + Number(o.total), 0);

  const lowStockProducts = products
    .map((p) => ({
      id: p.id,
      name: p.name,
      stock: p.variants.length > 0 ? p.variants.reduce((sum, v) => sum + v.stockQuantity, 0) : p.stockQuantity,
      status: getStockStatus(
        p.trackInventory,
        p.variants.length > 0 ? p.variants.reduce((sum, v) => sum + v.stockQuantity, 0) : p.stockQuantity
      ),
    }))
    .filter((p) => p.status === "low-stock" || p.status === "out-of-stock");

  const revenueByDay = new Map<string, number>();
  for (const order of chartOrders) {
    if (!order.paidAt) continue;
    const key = dayKey(order.paidAt);
    revenueByDay.set(key, (revenueByDay.get(key) ?? 0) + Number(order.total));
  }
  const chartData = Array.from({ length: 30 }, (_, i) => {
    const day = new Date(chartStart);
    day.setDate(day.getDate() + i);
    return { label: day.toLocaleDateString("en-NG", { day: "numeric", month: "short" }), amount: revenueByDay.get(dayKey(day)) ?? 0 };
  });

  const revenueLast30Days = chartData.reduce((sum, d) => sum + d.amount, 0);

  // Owner only: the steps are the owner's to do (their email, their bank details), and clearing
  // the notice hides it for the whole store.
  const isOwner = store.userId === session.user.id;
  const owner =
    isOwner && !store.setupNoticeDismissedAt
      ? await prisma.user.findUnique({ where: { id: session.user.id }, select: { emailVerified: true } })
      : null;
  const steps = owner
    ? setupSteps({
        emailVerified: Boolean(owner.emailVerified),
        hasProducts: products.length > 0,
        hasPayments: hasPaymentMethod(store),
        isPublished: store.isPublished,
      })
    : null;

  return (
    <div>
      <PageHeader
        title="Welcome back"
        description={store.name}
        action={
          <>
            {store.isPublished && (
              <Button href={`/shop/${store.slug}`} variant="secondary" target="_blank" rel="noopener noreferrer">
                View store <ArrowUpRight className="h-4 w-4" />
              </Button>
            )}
            <Button href="/dashboard/products/new">
              <Plus className="h-4 w-4" /> Add product
            </Button>
          </>
        }
      />

      {steps && <SetupNotice steps={steps} storeSlug={store.slug} />}

      <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
        <StatTile icon={ShoppingBag} tone="accent" label="Today's orders" value={todayOrdersCount.toString()} />
        <StatTile icon={TrendingUp} tone="brand" label="Revenue this month" value={formatNaira(revenueThisMonth)} />
        <StatTile icon={Clock} tone="amber" label="Orders needing action" value={actionableCount.toString()} />
      </div>

      <Card className="mt-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-sm font-semibold text-ink">Revenue, last 30 days</h2>
          <p className="font-display text-lg font-semibold tabular-nums text-ink">{formatNaira(revenueLast30Days)}</p>
        </div>
        <div className="mt-4">
          <RevenueChart data={chartData} />
        </div>
      </Card>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Orders needing action</h2>
            <Link href="/dashboard/orders" className="text-xs font-medium text-brand-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-3 divide-y divide-stone-100">
            {pendingOrders.map((order) => (
              <Link
                key={order.id}
                href={`/dashboard/orders/${order.id}`}
                className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2.5 text-sm transition-colors hover:bg-stone-50"
              >
                <div className="min-w-0 truncate">
                  <span className="font-medium text-ink">{order.orderNumber}</span>
                  <span className="ml-2 text-stone-500">{orderContact(order).name}</span>
                </div>
                <StatusBadge tone={orderStatusClass[order.status]}>{orderStatusLabel[order.status]}</StatusBadge>
              </Link>
            ))}
            {pendingOrders.length === 0 && (
              <p className="py-6 text-center text-sm text-stone-500">You&apos;re all caught up. Nothing needs action.</p>
            )}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Low stock alerts</h2>
            <Link href="/dashboard/products" className="text-xs font-medium text-brand-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-3 divide-y divide-stone-100">
            {lowStockProducts.slice(0, 8).map((p) => (
              <Link
                key={p.id}
                href={`/dashboard/products/${p.id}`}
                className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2.5 text-sm transition-colors hover:bg-stone-50"
              >
                <span className="min-w-0 truncate text-ink">{p.name}</span>
                <span className={`shrink-0 font-medium ${p.status === "out-of-stock" ? "text-red-600" : "text-amber-700"}`}>
                  {p.status === "out-of-stock" ? "Out of stock" : `${p.stock} left`}
                </span>
              </Link>
            ))}
            {lowStockProducts.length === 0 && <p className="py-6 text-center text-sm text-stone-500">Stock levels look healthy.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}
