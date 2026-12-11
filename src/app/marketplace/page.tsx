import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { getNicheCounts } from "@/lib/marketplace";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Marketplace" };
export const revalidate = 60;

export default async function MarketplacePage() {
  const niches = await getNicheCounts();

  return (
    <div className="flex flex-1 flex-col bg-white">
      <MarketingHeader />

      <main className="flex-1">
        <div className="border-b border-line bg-paper">
          <div className="mx-auto max-w-6xl px-5 pb-12 pt-14 sm:px-8 sm:pt-20">
            <p className="text-sm font-medium text-brand-700 animate-slide-up">Marketplace</p>
            <h1 className="mt-3 max-w-2xl font-display text-4xl font-semibold leading-[1.08] tracking-[-0.03em] text-ink animate-slide-up sm:text-5xl">
              Shop from independent Nigerian sellers.
            </h1>
            <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-stone-600 animate-slide-up">
              Browse stores on StoreHike by what they sell, then order straight from their storefront.
            </p>
          </div>
        </div>

        <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
          {niches.length === 0 ? (
            <div className="rounded-2xl bg-paper px-6 py-14 text-center ring-1 ring-line">
              <p className="font-display text-xl font-semibold text-ink">No published stores yet</p>
              <p className="mt-2 text-sm text-stone-600">Check back soon, or be the first seller listed here.</p>
              <Button href="/register" className="mt-6">
                Create your store
              </Button>
            </div>
          ) : (
            <>
              <h2 className="reveal text-sm font-medium text-stone-500">Browse by category</h2>
              <ul className="reveal-children mt-4 divide-y divide-line border-y border-line">
                {niches.map((n) => (
                  <li key={n.value}>
                    <Link
                      href={`/marketplace/${n.slug}`}
                      className="group -mx-3 flex items-center justify-between gap-4 rounded-lg px-3 py-5 transition-colors hover:bg-paper"
                    >
                      <div>
                        <p className="font-display text-lg font-semibold tracking-tight text-ink">{n.label}</p>
                        <p className="mt-0.5 text-sm text-stone-500">
                          {n.count} {n.count === 1 ? "seller" : "sellers"}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-stone-400 transition-all group-hover:translate-x-0.5 group-hover:text-brand-700" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
