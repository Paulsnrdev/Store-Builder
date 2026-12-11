import Link from "next/link";
import { Logo } from "@/components/marketing/logo";

const COLUMNS = [
  {
    heading: "Product",
    links: [
      { label: "Features", href: "/#features" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Pricing", href: "/#pricing" },
      { label: "Marketplace", href: "/marketplace" },
      { label: "Live example", href: "/shop/chunkz" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
  {
    heading: "Account",
    links: [
      { label: "Log in", href: "/login" },
      { label: "Create your store", href: "/register" },
    ],
  },
];

export function MarketingFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto max-w-6xl px-5 pb-8 pt-14 sm:px-8">
        <div className="reveal grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-stone-600">
              Hosted storefronts, checkout and order management for Instagram &amp; WhatsApp sellers in Nigeria.
            </p>
            <a
              href="mailto:support@storehike.site"
              className="mt-4 inline-block text-sm font-medium text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-brand-600"
            >
              support@storehike.site
            </a>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            {COLUMNS.map((col) => (
              <div key={col.heading}>
                <h3 className="text-xs font-medium uppercase tracking-[0.1em] text-stone-500">{col.heading}</h3>
                <ul className="mt-4 space-y-3">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="text-sm text-stone-700 transition-colors hover:text-brand-700">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-line pt-6 text-xs text-stone-500 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} StoreHike. All rights reserved.</p>
          <p>Made for Nigerian sellers · Card payments by Paystack</p>
        </div>
      </div>
    </footer>
  );
}
