import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function AdminOverviewPage() {
  const [totalStores, suspendedStores, totalPlans, activeSubscriptions] = await Promise.all([
    prisma.store.count(),
    prisma.store.count({ where: { isSuspended: true } }),
    prisma.plan.count(),
    prisma.subscription.count({ where: { status: "ACTIVE" } }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-stone-900">Admin overview</h1>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-stone-500">Total businesses</p>
          <p className="mt-1 text-2xl font-semibold text-stone-900">{totalStores}</p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-stone-500">Suspended</p>
          <p className="mt-1 text-2xl font-semibold text-stone-900">{suspendedStores}</p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-stone-500">Plans</p>
          <p className="mt-1 text-2xl font-semibold text-stone-900">{totalPlans}</p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-4">
          <p className="text-xs font-medium uppercase text-stone-500">Active subscriptions</p>
          <p className="mt-1 text-2xl font-semibold text-stone-900">{activeSubscriptions}</p>
        </div>
      </div>

      <div className="mt-6 flex gap-4">
        <Link href="/dist/businesses" className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800">
          Manage businesses
        </Link>
        <Link href="/dist/plans" className="rounded-md border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">
          Manage plans
        </Link>
      </div>
    </div>
  );
}
