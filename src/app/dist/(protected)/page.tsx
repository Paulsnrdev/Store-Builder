import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Banknote,
  CalendarDays,
  Clock,
  Landmark,
  ShoppingBag,
  Store,
  UserPlus,
  WalletCards,
} from "lucide-react";
import { getPlatformOverview } from "@/lib/admin-overview";
import { StatCard } from "@/components/admin/stat-card";
import { cn } from "@/lib/cn";

const count = new Intl.NumberFormat("en-NG");
const naira = (n: number) => `₦${n.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
const monthFormat = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "Africa/Lagos" });

// Cycled by position so each plan keeps a stable colour; Free is always first and grey.
const PLAN_BARS = ["bg-stone-400", "bg-sky-500", "bg-violet-500", "bg-amber-400", "bg-brand-500", "bg-rose-500", "bg-teal-500"];
const AVATAR_TONES = ["bg-brand-600", "bg-sky-600", "bg-violet-600", "bg-amber-500", "bg-rose-600", "bg-teal-600"];

export default async function AdminOverviewPage() {
  const overview = await getPlatformOverview();
  const totalOnPlans = overview.planCounts.reduce((sum, plan) => sum + plan.count, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">Overview</h1>
          <p className="mt-1 text-sm text-stone-500">The whole platform. Monthly figures run from the 1st, Lagos time.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-stone-600 shadow-card ring-1 ring-line">
          <CalendarDays className="h-3.5 w-3.5 text-brand-600" aria-hidden />
          {monthFormat.format(new Date())}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Businesses"
          value={count.format(overview.totalBusinesses)}
          hint={overview.suspendedBusinesses > 0 ? `${count.format(overview.suspendedBusinesses)} suspended` : "None suspended"}
          icon={Store}
          tone="brand"
        />
        <StatCard
          label="Active businesses"
          value={count.format(overview.activeBusinesses)}
          hint="Took an order in the last 30 days"
          icon={Activity}
          tone="sky"
        />
        <StatCard
          label="Orders"
          value={count.format(overview.totalOrders)}
          hint={`${count.format(overview.ordersThisMonth)} this month`}
          icon={ShoppingBag}
          tone="violet"
        />
        <StatCard label="New sign-ups" value={count.format(overview.newUsers)} hint="This month" icon={UserPlus} tone="amber" />
        <StatCard
          label="Subscription revenue"
          value={naira(overview.subscriptionRevenue)}
          hint="This month, successful plan payments"
          icon={Banknote}
          tone="teal"
        />
        <StatCard
          label="Store sales"
          value={naira(overview.storeSales)}
          hint="This month, paid orders across all stores"
          icon={Landmark}
          tone="indigo"
        />
        <StatCard
          label="Owed to sellers"
          value={naira(overview.owedToSellers)}
          hint="Collected for sellers, not yet withdrawn"
          icon={WalletCards}
          tone="orange"
        />
        <StatCard
          label="Pending withdrawals"
          value={count.format(overview.pendingWithdrawalCount)}
          hint={overview.pendingWithdrawalCount > 0 ? `${naira(overview.pendingWithdrawalAmount)} awaiting Paystack` : "Nothing in flight"}
          icon={Clock}
          tone="rose"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
          <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Plans</h2>
          <p className="mt-1 text-sm text-stone-500">Businesses on each plan now. Lapsed paid plans count as Free.</p>
          <ul className="mt-6 space-y-5" aria-label="Businesses by plan">
            {overview.planCounts.map((plan, i) => {
              const pct = totalOnPlans ? Math.round((plan.count / totalOnPlans) * 100) : 0;
              return (
                <li key={plan.id}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 font-medium text-ink">
                      <span className={cn("h-2.5 w-2.5 rounded-full", PLAN_BARS[i % PLAN_BARS.length])} aria-hidden />
                      {plan.name}
                    </span>
                    <span className="tabular-nums text-stone-500">
                      {count.format(plan.count)} · {pct}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className={cn("h-full rounded-full transition-[width]", PLAN_BARS[i % PLAN_BARS.length])}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Newest businesses</h2>
            <Link href="/dist/businesses" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:text-brand-800">
              View all <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
          {overview.recentBusinesses.length === 0 ? (
            <p className="mt-6 text-sm text-stone-500">No businesses yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {overview.recentBusinesses.map((business, i) => (
                <li key={business.id}>
                  <Link
                    href={`/dist/businesses/${business.id}`}
                    className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-paper"
                  >
                    {business.logoUrl ? (
                      <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-stone-100 ring-1 ring-line">
                        <Image src={business.logoUrl} alt="" fill sizes="40px" className="object-cover" />
                      </span>
                    ) : (
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-base font-semibold text-white",
                          AVATAR_TONES[i % AVATAR_TONES.length]
                        )}
                        aria-hidden
                      >
                        {business.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{business.name}</span>
                      <span className="block truncate text-xs text-stone-500">/shop/{business.slug}</span>
                    </span>
                    <span className="hidden shrink-0 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-800 ring-1 ring-inset ring-brand-600/15 sm:inline">
                      {business.planName}
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <StatusPill suspended={business.isSuspended} published={business.isPublished} />
                      <span className="text-xs text-stone-400">{dateFormat.format(business.createdAt)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function StatusPill({ suspended, published }: { suspended: boolean; published: boolean }) {
  const [label, dot, text] = suspended
    ? ["Suspended", "bg-rose-500", "text-rose-700"]
    : published
      ? ["Live", "bg-brand-500", "text-brand-700"]
      : ["Draft", "bg-stone-400", "text-stone-500"];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", text)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", dot)} aria-hidden />
      {label}
    </span>
  );
}
