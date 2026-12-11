import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FinalCta() {
  return (
    <section className="bg-brand-950 text-white">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24 lg:py-28">
        <p className="reveal font-mono text-xs uppercase tracking-[0.14em] text-white/50">Your store is one link away</p>
        <p
          className="reveal mt-5 font-display text-[clamp(1.75rem,5.2vw,4rem)] font-semibold leading-[1.05] tracking-[-0.035em]"
          aria-hidden="true"
        >
          <span className="block text-white/35 sm:inline">storehike.site/shop/</span>
          <span className="text-white">your-store</span>
          <span className="caret ml-1 inline-block h-[0.85em] w-[0.08em] translate-y-[0.12em] bg-saffron" />
        </p>

        <div className="mt-12 grid gap-8 border-t border-white/10 pt-10 lg:grid-cols-12 lg:items-end lg:gap-12">
          <h2 className="reveal font-display text-2xl font-semibold leading-snug tracking-[-0.02em] sm:text-3xl lg:col-span-7">
            Your customers are ready to buy. Give them a proper place to check out.
          </h2>
          <div className="reveal lg:col-span-5">
            <p className="leading-relaxed text-white/70">
              Start on the free plan, add your products today, and share your link before your next post goes up.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button href="/register" variant="inverse" size="lg" className="group">
                Create your store
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
              <Link
                href="/marketplace"
                className="rounded-lg px-4 py-2.5 text-center text-[15px] font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white"
              >
                Browse the marketplace
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
