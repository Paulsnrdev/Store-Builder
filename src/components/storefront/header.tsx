"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCart } from "@/components/storefront/cart-context";

type NavCategory = { id: string; name: string; slug: string };

export function StorefrontHeader({
  storeSlug,
  storeName,
  logoUrl,
  categories,
}: {
  storeSlug: string;
  storeName: string;
  logoUrl: string | null;
  categories: NavCategory[];
}) {
  const { itemCount } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const homeHref = `/shop/${storeSlug}`;
  const isHome = pathname === homeHref;

  useEffect(() => {
    if (!menuOpen) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <>
    <header className="sticky top-0 z-20 bg-(--store-primary,#111827)">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className="-ml-2 flex h-9 w-9 items-center justify-center rounded-md text-white sm:hidden"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
            </svg>
          </button>
          <Link href={`/shop/${storeSlug}`} className="flex items-center gap-2">
            {logoUrl ? (
              <Image src={logoUrl} alt={storeName} width={32} height={32} className="rounded-full object-cover" />
            ) : null}
            <span className="text-lg font-semibold text-white">{storeName}</span>
          </Link>
        </div>

        <nav className="hidden min-w-0 flex-1 items-center gap-5 overflow-x-auto text-sm font-medium whitespace-nowrap text-white/85 sm:flex">
          <Link href={homeHref} className={`shrink-0 ${isHome ? "font-semibold text-white" : "hover:text-white"}`}>
            Home
          </Link>
          {categories.map((c) => {
            const href = `/shop/${storeSlug}/category/${c.slug}`;
            const active = pathname === href;
            return (
              <Link key={c.id} href={href} className={`shrink-0 ${active ? "font-semibold text-white" : "hover:text-white"}`}>
                {c.name}
              </Link>
            );
          })}
        </nav>

        <Link href={`/shop/${storeSlug}/cart`} className="relative flex shrink-0 items-center gap-1 text-sm font-medium text-white">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 1.87-4.694 2.25-7.5H5.106M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
          </svg>
          {itemCount > 0 && (
            <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-white text-xs font-semibold text-(--store-primary,#111827)">
              {itemCount}
            </span>
          )}
        </Link>
      </div>
    </header>

    {/* Off-canvas nav drawer (mobile only). Rendered as a sibling of <header>, not a
        descendant, header's backdrop-blur creates a containing block in Safari that
        would otherwise confine this fixed-position panel to the header's own height. */}
    <div
        className={`fixed inset-0 z-30 sm:hidden ${menuOpen ? "pointer-events-auto" : "pointer-events-none"}`}
        aria-hidden={!menuOpen}
      >
        <div
          onClick={() => setMenuOpen(false)}
          className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${menuOpen ? "opacity-100" : "opacity-0"}`}
        />
        <nav
          className={`absolute inset-y-0 left-0 flex w-72 max-w-[80%] flex-col bg-white shadow-xl transition-transform duration-300 ease-out ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
            <span className="text-lg font-semibold text-gray-900">{storeName}</span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="flex h-9 w-9 items-center justify-center rounded-md text-gray-700"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <ul className="flex-1 space-y-1 overflow-y-auto p-4">
            <li>
              <Link
                href={homeHref}
                onClick={() => setMenuOpen(false)}
                aria-current={isHome ? "page" : undefined}
                className={`block rounded-md px-2 py-2 text-sm font-medium ${
                  isHome ? "bg-gray-100 text-gray-900" : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                Home{isHome ? " (you're here)" : ""}
              </Link>
            </li>
            {categories.map((c) => {
              const href = `/shop/${storeSlug}/category/${c.slug}`;
              const active = pathname === href;
              return (
                <li key={c.id}>
                  <Link
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`block rounded-md px-2 py-2 text-sm font-medium ${
                      active ? "bg-gray-100 text-gray-900" : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    {c.name}
                    {active ? " (you're here)" : ""}
                  </Link>
                </li>
              );
            })}
            <li className="mt-1 border-t border-gray-100 pt-1">
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="block rounded-md px-2 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50"
              >
                Selling on StoreHike? Log in
              </Link>
            </li>
          </ul>
        </nav>
    </div>
    </>
  );
}
