import { requireStoreOwner } from "@/lib/store";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { PlanPicker } from "@/components/dashboard/plan-picker";
import { CancelSubscriptionButton } from "@/components/dashboard/cancel-subscription-button";
import { SubscriptionStatusPoller } from "@/components/dashboard/subscription-status-poller";
import { isSubscriptionEntitled, FREE_PRODUCT_LIMIT, FREE_PLAN_SLUG } from "@/lib/plan-limits";
import { CYCLE_LABEL } from "@/lib/billing-cycles";
import { formatDate } from "@/lib/format";

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const store = await requireStoreOwner();

  const [plans, productCount] = await Promise.all([
    prisma.plan.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.product.count({ where: { storeId: store.id } }),
  ]);

  const subscription = store.subscription;
  const entitled = isSubscriptionEntitled(subscription);
  const currentPlanName = entitled ? subscription!.plan.name : "Free";
  const currentLimit = entitled ? subscription!.plan.productLimit : FREE_PRODUCT_LIMIT;

  const awaitingConfirmation = status === "successful" && (!entitled || subscription?.status !== "ACTIVE");

  return (
    <div className="space-y-6">
      <PageHeader title="Billing" description="Manage your StoreHike plan." />

      <Card>
        <h2 className="text-sm font-semibold text-stone-900">Current plan</h2>
        <p className="mt-2 text-2xl font-bold text-stone-900">{currentPlanName}</p>

        {awaitingConfirmation && <SubscriptionStatusPoller />}

        {subscription && subscription.currentPeriodEnd && (
          <p className={`mt-1 text-sm ${entitled ? "text-stone-500" : "font-medium text-red-700"}`}>
            {planStatusLine(subscription, entitled)}
          </p>
        )}

        <p className="mt-3 text-sm text-stone-600">
          {productCount} product{productCount === 1 ? "" : "s"} used
          {currentLimit == null ? " (unlimited)" : ` of ${currentLimit}`}
        </p>

        {entitled && subscription!.status !== "CANCELED" && (
          <div className="mt-4">
            <CancelSubscriptionButton />
          </div>
        )}
      </Card>

      <div>
        <h2 className="text-sm font-semibold text-stone-900">Change plan</h2>
        <div className="mt-3">
          <PlanPicker
            plans={plans.map((p) => ({
              slug: p.slug,
              name: p.name,
              monthlyPrice: Number(p.monthlyPrice),
              productLimit: p.productLimit,
            }))}
            // Every store is on Free unless it's entitled to a paid plan, with or without a subscription row.
            currentPlanSlug={entitled ? subscription!.plan.slug : FREE_PLAN_SLUG}
          />
        </div>
      </div>
    </div>
  );
}

type BillingSubscription = NonNullable<Awaited<ReturnType<typeof requireStoreOwner>>["subscription"]>;

function planStatusLine(subscription: BillingSubscription, entitled: boolean): string {
  const date = formatDate(subscription.currentPeriodEnd!);
  if (!entitled) {
    // A declined renewal marks the plan PAST_DUE as soon as Paystack reports it, which can be
    // before the period end date; otherwise the period simply ran out.
    return subscription.status === "PAST_DUE" && subscription.currentPeriodEnd! > new Date()
      ? `Your ${subscription.plan.name} plan's renewal payment didn't go through, so your store is on the Free plan.`
      : `Your ${subscription.plan.name} plan ended on ${date}. Your store is on the Free plan.`;
  }
  if (subscription.status === "CANCELED") return `Canceled. Features stay active until ${date}.`;
  if (subscription.paystackCustomerCode) {
    return `Renews ${CYCLE_LABEL[subscription.interval].toLowerCase()}, next charge ${date}.`;
  }
  return `Access granted until ${date} (no payment on file).`;
}
