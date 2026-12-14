// Building blocks for the product previews on the marketing pages. They render
// believable StoreHike UI out of plain markup so the homepage shows the actual
// product rather than illustrations or screenshots that drift out of date.
import { cn } from "@/lib/cn";

// Soft studio-style gradients stand in for product photos in the demo store.
const SWATCHES = {
  sage: {
    backgroundImage:
      "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.55), transparent 55%), linear-gradient(160deg, #d6e2d1, #8fa98a)",
  },
  gold: {
    backgroundImage:
      "radial-gradient(circle at 70% 30%, rgba(255,255,255,0.6), transparent 45%), linear-gradient(135deg, #f6d38b, #d49a3a)",
  },
  lilac: {
    backgroundImage:
      "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.55), transparent 50%), linear-gradient(150deg, #e6dcff, #a993f0)",
  },
  sand: {
    backgroundImage:
      "radial-gradient(circle at 60% 30%, rgba(255,255,255,0.5), transparent 50%), linear-gradient(160deg, #efe4d3, #cdb89a)",
  },
} satisfies Record<string, React.CSSProperties>;

export type SwatchName = keyof typeof SWATCHES;

export const DEMO_STORE = { name: "Adunni Studio", slug: "adunni" };

export const DEMO_CATEGORIES = ["All", "New in", "Clothing", "Bags", "Jewellery"];

export const DEMO_PRODUCTS: { name: string; price: number; swatch: SwatchName; stock: number; variants: string }[] = [
  { name: "Oversized linen shirt", price: 24500, swatch: "sage", stock: 6, variants: "S · M · L" },
  { name: "Gold hoop earrings", price: 18000, swatch: "gold", stock: 2, variants: "Gold · Silver" },
  { name: "Mini crossbody bag", price: 9800, swatch: "lilac", stock: 14, variants: "Lilac · Black" },
  { name: "Wide-leg trousers", price: 32000, swatch: "sand", stock: 0, variants: "M · L · XL" },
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
