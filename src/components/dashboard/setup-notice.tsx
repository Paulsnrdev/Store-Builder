import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, PartyPopper } from "lucide-react";
import { clearSetupNotice } from "@/lib/actions/store-setup";
import type { SetupStep } from "@/lib/store-setup";
import { cn } from "@/lib/cn";

function ClearNoticeForm() {
  return (
    <form action={clearSetupNotice} className="shrink-0">
      <button
        type="submit"
        className="rounded-lg px-3 py-1.5 text-xs font-medium text-stone-600 ring-1 ring-line transition-colors hover:bg-white hover:text-ink"
      >
        Clear notice
      </button>
    </form>
  );
}

/** Shown to the owner on the dashboard until they clear it, even after every step is done. */
export function SetupNotice({ steps, storeSlug }: { steps: SetupStep[]; storeSlug: string }) {
  const doneCount = steps.filter((s) => s.done).length;
  const allDone = doneCount === steps.length;

  if (allDone) {
    return (
      <section className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-brand-200 bg-brand-50/60 p-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
          <PartyPopper className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Your store is ready to sell</h2>
          <p className="mt-0.5 text-sm text-stone-600">
            Every setup step is done. Share your link:{" "}
            <a href={`/shop/${storeSlug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-medium text-brand-700 hover:underline">
              /shop/{storeSlug} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </a>
          </p>
        </div>
        <ClearNoticeForm />
      </section>
    );
  }

  return (
    <section className="mt-6 rounded-2xl border border-brand-200 bg-brand-50/60 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Get your store ready to sell</h2>
          <p className="mt-1 text-sm text-stone-600">Finish these steps and your store link is ready to share.</p>
        </div>
        <ClearNoticeForm />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <div
          className="h-2 flex-1 overflow-hidden rounded-full bg-white ring-1 ring-line"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={steps.length}
          aria-valuenow={doneCount}
          aria-label="Setup progress"
        >
          <div className="h-full rounded-full bg-brand-500 transition-[width]" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
        <span className="shrink-0 text-xs font-medium tabular-nums text-stone-600">
          {doneCount} of {steps.length} done
        </span>
      </div>

      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
        {steps.map((step, i) => {
          const content = (
            <>
              {step.done ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-label="Done" />
              ) : (
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-stone-500 ring-1 ring-stone-300">
                  {i + 1}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className={cn("block text-sm", step.done ? "text-stone-500 line-through" : "font-medium text-ink")}>{step.label}</span>
                {!step.done && <span className="mt-0.5 block text-xs text-stone-500">{step.detail}</span>}
              </span>
              {!step.done && step.href && <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" aria-hidden />}
            </>
          );
          const className = "flex h-full items-start gap-3 rounded-lg bg-white px-4 py-3 ring-1 ring-line";
          return (
            <li key={step.key}>
              {!step.done && step.href ? (
                <Link href={step.href} className={cn(className, "transition-colors hover:ring-brand-300")}>
                  {content}
                </Link>
              ) : (
                <div className={className}>{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
