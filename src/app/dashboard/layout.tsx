import { getCurrentStore, requireSession } from "@/lib/store";
import { isSubscriptionEntitled } from "@/lib/plan-limits";
import { Sidebar } from "@/components/dashboard/sidebar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const store = await getCurrentStore();
  const planName = isSubscriptionEntitled(store.subscription) ? store.subscription!.plan.name : "Free";

  return (
    <div className="min-h-screen bg-paper sm:flex print:block print:bg-white">
      <Sidebar
        storeName={store.name}
        storeSlug={store.slug}
        logoUrl={store.logoUrl}
        isPublished={store.isPublished}
        planName={planName}
        isOwner={store.userId === session.user.id}
      />
      <main className="min-w-0 flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-10 lg:py-8 print:p-0">
        <div className="mx-auto w-full max-w-6xl print:max-w-none">{children}</div>
      </main>
    </div>
  );
}
