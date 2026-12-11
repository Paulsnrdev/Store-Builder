import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";

export function StaticPageLayout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <MarketingHeader />

      <main className="flex-1">
        <div className="border-b border-line bg-paper">
          <div className="mx-auto max-w-3xl px-5 pb-12 pt-14 sm:px-8 sm:pt-20">
            <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] text-ink animate-slide-up sm:text-5xl">
              {title}
            </h1>
          </div>
        </div>

        <div className="mx-auto max-w-3xl animate-fade-in px-5 py-12 sm:px-8 sm:py-16">
          <div className="space-y-4 text-base leading-relaxed text-stone-700 [&_a]:font-medium [&_a]:text-brand-700 [&_a]:underline [&_a]:decoration-brand-200 [&_a]:underline-offset-4 hover:[&_a]:decoration-brand-600 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-ink [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
            {children}
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
