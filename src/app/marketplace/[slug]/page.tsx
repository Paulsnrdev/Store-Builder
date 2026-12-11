import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getStoresByNiche } from "@/lib/marketplace";
import { nicheBySlug } from "@/lib/store-niches";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { StoreCard } from "@/components/marketing/store-card";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const niche = nicheBySlug(slug);
  return { title: niche ? niche.label : "Marketplace" };
}

export default async function MarketplaceNichePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const niche = nicheBySlug(slug);
  if (!niche) notFound();

  const stores = await getStoresByNiche(niche.value);

  return (
    <div className="flex flex-1 flex-col bg-white">
      <MarketingHeader />

      <main className="flex-1">
        <div className="border-b border-line bg-paper">
          <div className="mx-auto max-w-6xl px-5 pb-12 pt-10 sm:px-8 sm:pt-14">
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-1.5 text-sm text-stone-600 transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" /> Marketplace
            </Link>
            <h1 className="mt-6 font-display text-4xl font-semibold tracking-[-0.03em] text-ink animate-slide-up sm:text-5xl">
              {niche.label}
            </h1>
            <p className="mt-3 text-stone-600">
              {stores.length} {stores.length === 1 ? "seller" : "sellers"} in this category
            </p>
          </div>
        </div>

        <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
          {stores.length === 0 ? (
            <p className="rounded-2xl bg-paper px-6 py-14 text-center text-sm text-stone-600 ring-1 ring-line">
              No sellers here yet.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {stores.map((store) => (
                <div key={store.id} className="reveal">
                  <StoreCard store={store} />
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
