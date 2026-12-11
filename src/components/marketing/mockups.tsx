// Building blocks for the product previews on the marketing pages. They render
// believable StoreHike UI out of plain markup so the homepage shows the actual
// product rather than illustrations or screenshots that drift out of date.
import { cn } from "@/lib/cn";

// Fabric patterns stand in for product photos in the demo store.
const SWATCHES = {
  adire: {
    backgroundColor: "#22356f",
    backgroundImage:
      "radial-gradient(circle, #c9d4f5 1.6px, transparent 2px), radial-gradient(circle, rgba(201,212,245,0.35) 1px, transparent 1.4px)",
    backgroundSize: "14px 14px, 14px 14px",
    backgroundPosition: "0 0, 7px 7px",
  },
  asoOke: {
    backgroundImage:
      "repeating-linear-gradient(90deg, #8a4b14 0 7px, #e2a33b 7px 10px, #5a2f0e 10px 16px, #f3d59a 16px 18px)",
  },
  ankara: {
    backgroundColor: "#d9682a",
    backgroundImage:
      "radial-gradient(circle, #0f5a5a 0 4px, transparent 4.5px), radial-gradient(circle, #f6d08b 0 8px, transparent 8.5px)",
    backgroundSize: "22px 22px, 22px 22px",
    backgroundPosition: "0 0, 11px 11px",
  },
  linen: {
    backgroundColor: "#e8dfcf",
    backgroundImage: "repeating-linear-gradient(45deg, rgba(120,100,70,0.09) 0 2px, transparent 2px 6px)",
  },
} satisfies Record<string, React.CSSProperties>;

export type SwatchName = keyof typeof SWATCHES;

export const DEMO_STORE = { name: "Adunni Fabrics", slug: "adunni" };

export const DEMO_PRODUCTS: { name: string; price: number; swatch: SwatchName; stock: number; variants: string }[] = [
  { name: "Indigo adire two-piece", price: 24500, swatch: "adire", stock: 6, variants: "S · M · L" },
  { name: "Aso-oke gele set", price: 18000, swatch: "asoOke", stock: 2, variants: "Gold · Wine" },
  { name: "Ankara tote bag", price: 9800, swatch: "ankara", stock: 14, variants: "One size" },
  { name: "Linen kaftan", price: 32000, swatch: "linen", stock: 0, variants: "M · L · XL" },
];

export function Swatch({ name, className }: { name: SwatchName; className?: string }) {
  return <div aria-hidden="true" className={cn("rounded-md", className)} style={SWATCHES[name]} />;
}

export function BrowserFrame({ url, className, children }: { url: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("overflow-hidden rounded-xl bg-white shadow-float", className)}>
      <div className="flex items-center gap-3 border-b border-stone-200/80 bg-stone-50 px-3 py-2">
        <div className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-stone-300" />
        </div>
        <div className="mx-auto flex min-w-0 max-w-[60%] flex-1 items-center justify-center gap-1.5 rounded-md bg-white px-3 py-1 text-[11px] text-stone-500 ring-1 ring-stone-200">
          <svg className="h-2.5 w-2.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <span className="truncate">{url}</span>
        </div>
        <span className="w-[42px]" aria-hidden="true" />
      </div>
      {children}
    </div>
  );
}

export function PhoneFrame({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-[2rem] bg-ink p-1.5 shadow-float", className)}>
      <div className="relative overflow-hidden rounded-[1.6rem] bg-white">
        <div className="absolute left-1/2 top-1.5 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-ink" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}

const PILL_CLASS = {
  Paid: "bg-brand-50 text-brand-700 ring-brand-600/15",
  Pending: "bg-amber-50 text-amber-700 ring-amber-600/15",
  Shipped: "bg-sky-50 text-sky-700 ring-sky-600/15",
  Delivered: "bg-stone-100 text-stone-700 ring-stone-600/10",
} as const;

export function StatusPill({ status }: { status: keyof typeof PILL_CLASS }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset", PILL_CLASS[status])}>
      {status}
    </span>
  );
}
