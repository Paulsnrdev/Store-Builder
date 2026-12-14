// Building blocks for the product previews on the marketing pages. They render
// believable StoreHike UI out of plain markup so the homepage shows the actual
// product rather than illustrations or screenshots that drift out of date.
import Image from "next/image";
import { cn } from "@/lib/cn";

export const DEMO_STORE = { name: "Adunni Studio", slug: "adunni" };

export const DEMO_CATEGORIES = ["All", "New in", "Fashion", "Tech", "Home"];

// Photos are from Lorem Picsum (Unsplash licence), stored in public/demo.
export const DEMO_PRODUCTS: { name: string; price: number; image: string; stock: number; variants: string }[] = [
  { name: "White leather heels", price: 24500, image: "/demo/heels.jpg", stock: 6, variants: "38 · 39 · 40" },
  { name: "Wireless controller", price: 18000, image: "/demo/controller.jpg", stock: 2, variants: "Black · White" },
  { name: "Stamp print mug", price: 9800, image: "/demo/mug.jpg", stock: 14, variants: "One size" },
  { name: "Retro film camera", price: 32000, image: "/demo/camera.jpg", stock: 0, variants: "Silver" },
];

// Product names sit next to every photo, so the images are decorative.
export function ProductImage({ src, className }: { src: string; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-md bg-stone-100", className)}>
      <Image src={src} alt="" fill sizes="200px" className="object-cover" />
    </div>
  );
}

export function StoreMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex items-center justify-center rounded-full bg-ink font-display font-semibold text-white", className)}
    >
      {DEMO_STORE.name[0]}
    </span>
  );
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
