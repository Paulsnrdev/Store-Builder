import { prisma } from "@/lib/prisma";
import { FREE_PLAN_SLUG, isSubscriptionEntitled } from "@/lib/plan-limits";

const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// Orders that represent money actually collected. PENDING/EXPIRED never got paid, and
// CANCELLED/REFUNDED didn't stick.
const PAID_STATUSES = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

/** Midnight on the 1st of the current month in Lagos (UTC+1, no DST), as a UTC instant. */
export function startOfMonthLagos(now = new Date()): Date {
  const lagos = new Date(now.getTime() + LAGOS_OFFSET_MS);
  return new Date(Date.UTC(lagos.getUTCFullYear(), lagos.getUTCMonth(), 1) - LAGOS_OFFSET_MS);
}

/**
 * One row per plan, Free first. Stores with no entitled subscription are Free; if an admin also
 * created an actual "free" Plan row, its subscribers are folded into that same Free row rather
 * than listed twice.
 */
function mergeFree(
  plans: { id: string; name: string; slug: string }[],
  planCounts: Map<string, number>,
  unentitledCount: number
) {
  const freePlan = plans.find((plan) => plan.slug === FREE_PLAN_SLUG);
  const free = { id: freePlan?.id ?? FREE_PLAN_SLUG, name: "Free", count: unentitledCount + (freePlan ? (planCounts.get(freePlan.id) ?? 0) : 0) };
  const paid = plans
    .filter((plan) => plan !== freePlan)
    .map((plan) => ({ id: plan.id, name: plan.name, count: planCounts.get(plan.id) ?? 0 }));
  return [free, ...paid];
}

export async function getPlatformOverview() {
  const monthStart = startOfMonthLagos();
  const thirtyDaysAgo = new Date(Date.now() - 30 * DAY_MS);

  // The pool is small (connection_limit=3), so every store-level figure comes from one read of
  // the Store table rather than a separate query each.
  const [
    stores,
    plans,
    activeStores,
    totalOrders,
    ordersThisMonth,
    newUsers,
    subscriptionRevenue,
    storeSales,
    pendingWithdrawals,
  ] = await Promise.all([
    prisma.store.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        createdAt: true,
        isPublished: true,
        isSuspended: true,
        ledgerBalance: true,
        subscription: { include: { plan: true } },
      },
    }),
    prisma.plan.findMany({ orderBy: [{ sortOrder: "asc" }, { monthlyPrice: "asc" }], select: { id: true, name: true, slug: true } }),
    prisma.order.groupBy({ by: ["storeId"], where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.order.count(),
    prisma.order.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.user.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.subscriptionPayment.aggregate({
      _sum: { amount: true },
      where: { status: "successful", createdAt: { gte: monthStart } },
    }),
    prisma.order.aggregate({
      _sum: { total: true },
      where: { createdAt: { gte: monthStart }, status: { in: [...PAID_STATUSES] } },
    }),
    prisma.ledgerEntry.aggregate({
      _sum: { amount: true },
      _count: true,
      where: { reason: "WITHDRAWAL", status: "PENDING" },
    }),
  ]);

  // Lapsed or canceled-and-expired paid plans count as Free, same rule the app uses to gate features.
  const planCounts = new Map<string, number>();
  let unentitledCount = 0;
  let suspendedBusinesses = 0;
  let owedToSellers = 0;
  const planNameByStore = new Map<string, string>();
  for (const store of stores) {
    if (store.isSuspended) suspendedBusinesses++;
    owedToSellers += Number(store.ledgerBalance);
    if (store.subscription && isSubscriptionEntitled(store.subscription)) {
      planCounts.set(store.subscription.planId, (planCounts.get(store.subscription.planId) ?? 0) + 1);
      planNameByStore.set(store.id, store.subscription.plan.slug === FREE_PLAN_SLUG ? "Free" : store.subscription.plan.name);
    } else {
      unentitledCount++;
    }
  }

  return {
    totalBusinesses: stores.length,
    suspendedBusinesses,
    activeBusinesses: activeStores.length,
    totalOrders,
    ordersThisMonth,
    newUsers,
    subscriptionRevenue: Number(subscriptionRevenue._sum.amount ?? 0),
    storeSales: Number(storeSales._sum.total ?? 0),
    owedToSellers,
    pendingWithdrawalCount: pendingWithdrawals._count,
    pendingWithdrawalAmount: Number(pendingWithdrawals._sum.amount ?? 0),
    planCounts: mergeFree(plans, planCounts, unentitledCount),
    recentBusinesses: stores.slice(0, 6).map((store) => ({
      id: store.id,
      name: store.name,
      slug: store.slug,
      logoUrl: store.logoUrl,
      createdAt: store.createdAt,
      isPublished: store.isPublished,
      isSuspended: store.isSuspended,
      planName: planNameByStore.get(store.id) ?? "Free",
    })),
  };
}
