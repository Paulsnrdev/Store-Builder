import Link from "next/link";
import { ShoppingBag, TrendingUp, Clock, Plus, ArrowUpRight, ArrowRight, CheckCircle2 } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentStore } from "@/lib/store";
import { getStockStatus } from "@/lib/inventory-status";
import { orderStatusLabel, orderStatusClass } from "@/lib/order-status-display";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { StatTile } from "@/components/dashboard/stat-tile";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { formatNaira } from "@/lib/format";

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default async function DashboardHomePage() {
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
  const setupSteps = [
    { done: products.length > 0, label: "Add your first product", href: "/dashboard/products/new" },
    { done: store.isPublished, label: "Publish your store", href: "/dashboard/settings" },
  ];
  const setupComplete = setupSteps.every((s) => s.done);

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

      {!setupComplete && (
        <Card className="mt-6 border-brand-200 bg-brand-50/50">
          <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Get your store ready to sell</h2>
          <p className="mt-1 text-sm text-stone-600">Finish these steps and your store link is ready to share.</p>
          <ol className="mt-4 grid gap-2 sm:grid-cols-2">
            {setupSteps.map((step, i) => (
              <li key={step.label}>
                <Link
                  href={step.href}
                  className="flex items-center gap-3 rounded-lg bg-white px-4 py-3 text-sm ring-1 ring-line transition-colors hover:ring-brand-300"
                >
                  {step.done ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-600" />
                  ) : (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-stone-500 ring-1 ring-stone-300">
                      {i + 1}
                    </span>
                  )}
                  <span className={step.done ? "text-stone-500 line-through" : "font-medium text-ink"}>{step.label}</span>
                  {!step.done && <ArrowRight className="ml-auto h-4 w-4 text-stone-400" />}
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
        <StatTile icon={ShoppingBag} tone="accent" label="Today's orders" value={todayOrdersCount.toString()} />
        <StatTile icon={TrendingUp} tone="brand" label="Revenue this month" value={formatNaira(revenueThisMonth)} />
        <StatTile icon={Clock} tone="amber" label="Orders needing action" value={actionableCount.toString()} />
      </div>

      <Card className="mt-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-sm font-semibold text-ink">Revenue — last 30 days</h2>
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
                  <span className="ml-2 text-stone-500">{order.customer.name}</span>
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
