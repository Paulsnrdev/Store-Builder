import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

const TONE_CLASS = {
  brand: "bg-brand-50 text-brand-700",
  accent: "bg-brand-100 text-brand-800",
  amber: "bg-amber-50 text-amber-700",
} as const;

export function StatTile({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  tone: keyof typeof TONE_CLASS;
}) {
  return (
    // Compact single row on phones so three stats don't push content below the fold.
    <Card className="flex items-center justify-between gap-3 py-4 lg:block lg:py-5">
      <div className="flex min-w-0 items-center gap-3 lg:flex-row-reverse lg:justify-between">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONE_CLASS[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
        <p className="truncate text-sm text-stone-600">{label}</p>
      </div>
      <p className="shrink-0 font-display text-xl font-semibold tabular-nums tracking-[-0.02em] text-ink lg:mt-2 lg:text-[1.75rem]">
        {value}
      </p>
    </Card>
  );
}
