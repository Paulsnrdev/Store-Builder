import { formatNaira } from "@/lib/format";

/** Revenue bars per period (days or months); the latest period is emphasised. */
export function RevenueChart({ data }: { data: { label: string; amount: number }[] }) {
  const peak = Math.max(...data.map((d) => d.amount), 0);
  const max = Math.max(peak, 1); // avoid dividing by zero when there's no revenue yet
  const lastIndex = data.length - 1;

  return (
    <figure>
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-stone-200" aria-hidden="true" />
        <div
          className="flex h-36 gap-0.5"
          role="img"
          aria-label={`Revenue from ${data[0]?.label} to ${data[lastIndex]?.label}`}
        >
          {data.map((d, i) => (
            <div key={i} className="group relative flex flex-1 items-end">
              <div
                className={`w-full rounded-t-sm transition-colors duration-150 ${
                  d.amount === 0
                    ? "bg-stone-200"
                    : i === lastIndex
                      ? "bg-brand-600"
                      : "bg-brand-300 group-hover:bg-brand-600"
                }`}
                style={{ height: `${Math.max((d.amount / max) * 100, d.amount > 0 ? 4 : 2)}%` }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs text-white opacity-0 shadow-float transition-opacity duration-150 group-hover:opacity-100">
                <span className="text-white/60">{d.label}</span> · {formatNaira(d.amount)}
              </div>
            </div>
          ))}
        </div>
      </div>
      <figcaption className="mt-2 flex justify-between text-[11px] text-stone-500">
        <span>{data[0]?.label}</span>
        <span>Peak {formatNaira(peak)}</span>
        <span>{data[lastIndex]?.label}</span>
      </figcaption>
    </figure>
  );
}
