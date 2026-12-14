import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

// Literal class strings so Tailwind can see them; one tint per card keeps the grid scannable.
const TONES = {
  brand: { chip: "bg-brand-50 text-brand-700 ring-brand-600/15", bar: "bg-brand-500" },
  sky: { chip: "bg-sky-50 text-sky-700 ring-sky-600/15", bar: "bg-sky-500" },
  violet: { chip: "bg-violet-50 text-violet-700 ring-violet-600/15", bar: "bg-violet-500" },
  amber: { chip: "bg-amber-50 text-amber-700 ring-amber-600/15", bar: "bg-amber-400" },
  rose: { chip: "bg-rose-50 text-rose-700 ring-rose-600/15", bar: "bg-rose-500" },
  teal: { chip: "bg-teal-50 text-teal-700 ring-teal-600/15", bar: "bg-teal-500" },
  indigo: { chip: "bg-indigo-50 text-indigo-700 ring-indigo-600/15", bar: "bg-indigo-500" },
  orange: { chip: "bg-orange-50 text-orange-700 ring-orange-600/15", bar: "bg-orange-500" },
} as const;

export type Tone = keyof typeof TONES;

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone: Tone;
}) {
  const t = TONES[tone];
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-white p-4 shadow-card transition-shadow hover:shadow-card-hover sm:p-5">
      <span className={cn("absolute inset-x-0 top-0 h-1", t.bar)} aria-hidden />
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-stone-500 sm:text-sm">{label}</p>
        <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset sm:h-9 sm:w-9", t.chip)}>
          <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden />
        </span>
      </div>
      <p className="mt-3 truncate font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}
