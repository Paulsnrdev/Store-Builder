import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

type Store = {
  slug: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  _count: { products: number };
};

export function StoreCard({ store }: { store: Store }) {
  return (
    <Link
      href={`/shop/${store.slug}`}
      className="group flex h-full flex-col rounded-2xl bg-white p-6 ring-1 ring-line transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover hover:ring-stone-300"
    >
      <div className="flex items-center gap-3">
        {store.logoUrl ? (
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-stone-100 ring-1 ring-line">
            <Image src={store.logoUrl} alt="" fill sizes="48px" className="object-cover" />
          </div>
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 font-display text-lg font-semibold text-brand-700">
            {store.name.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <h3 className="truncate font-display text-lg font-semibold tracking-tight text-ink">{store.name}</h3>
          <p className="text-xs text-stone-500">
            {store._count.products} {store._count.products === 1 ? "product" : "products"}
          </p>
        </div>
      </div>
      {store.description && <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-stone-600">{store.description}</p>}
      <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-medium text-brand-700">
        Visit store
        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
