import Link from "next/link";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { FilterSelect } from "@/components/dashboard/filter-select";
import { FREE_PLAN_SLUG, isSubscriptionEntitled } from "@/lib/plan-limits";

type StoreSubscription = Prisma.SubscriptionGetPayload<{ include: { plan: true } }> | null;

/** The plan the store is actually on, which is Free whenever it isn't entitled to a paid one. */
function planLabel(subscription: StoreSubscription): string {
  if (!subscription || subscription.plan.slug === FREE_PLAN_SLUG) return "Free";
  if (isSubscriptionEntitled(subscription)) return `${subscription.plan.name} (${subscription.interval.toLowerCase()})`;
  return `Free (${subscription.plan.name} lapsed)`;
}

export default async function AdminBusinessesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const { q, status } = await searchParams;

  const where: Prisma.StoreWhereInput = {
    ...(status === "suspended" ? { isSuspended: true } : {}),
    ...(status === "active" ? { isSuspended: false } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { user: { email: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const stores = await prisma.store.findMany({
    where,
    include: { user: true, subscription: { include: { plan: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-semibold text-stone-900">Businesses</h1>

      <form className="mt-4 flex flex-wrap items-center gap-3" method="get">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search store name, slug, or owner email"
          className="w-80 rounded-md border border-stone-300 px-3 py-2 text-sm"
        />
        <FilterSelect name="status" defaultValue={status ?? ""}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </FilterSelect>
        <button type="submit" className="rounded-md border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">
          Filter
        </button>
        {(q || status) && (
          <Link href="/dist/businesses" className="text-sm text-stone-500 hover:underline">
            Clear
          </Link>
        )}
      </form>

      <div className="mt-4 overflow-x-auto rounded-lg border border-stone-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-xs font-medium uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">Store</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Created</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {stores.map((store) => (
              <tr key={store.id}>
                <td className="px-4 py-3">
                  <Link href={`/dist/businesses/${store.id}`} className="font-medium text-stone-900 hover:underline">
                    {store.name}
                  </Link>
                  <div className="text-xs text-stone-400">/shop/{store.slug}</div>
                </td>
                <td className="px-4 py-3 text-stone-700">
                  <div>{store.user.name}</div>
                  <div className="text-xs text-stone-400">{store.user.email}</div>
                </td>
                <td className="px-4 py-3 text-stone-500">{planLabel(store.subscription)}</td>
                <td className="px-4 py-3">
                  {store.isSuspended ? (
                    <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-700">Suspended</span>
                  ) : store.isPublished ? (
                    <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700">Published</span>
                  ) : (
                    <span className="rounded-full bg-stone-100 px-2 py-1 text-xs font-medium text-stone-600">Unpublished</span>
                  )}
                </td>
                <td className="px-4 py-3 text-stone-500">
                  {store.createdAt.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/dist/businesses/${store.id}`} className="font-medium text-stone-600 hover:underline">
                    Manage
                  </Link>
                </td>
              </tr>
            ))}
            {stores.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stone-400">
                  No businesses found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
