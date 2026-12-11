import { CreditCard, Link2, PackageCheck } from "lucide-react";
import { Logo } from "@/components/marketing/logo";

const MAX_WIDTH = { sm: "max-w-sm", md: "max-w-md" } as const;

const SELLING_POINTS = [
  { icon: Link2, title: "Your own store link", body: "Share it in your bio and status. Customers order without a single DM." },
  { icon: CreditCard, title: "Paid your customers' way", body: "Bank transfer or cash on delivery, plus card payments on paid plans." },
  { icon: PackageCheck, title: "Every order in one place", body: "Track each one from paid to delivered, with stock that updates itself." },
];

/**
 * Shared frame for the auth screens. Phones get a single centred card; large
 * screens split into a brand panel on the left and the form on the right.
 */
export function AuthCard({
  title,
  description,
  size = "sm",
  children,
}: {
  title: string;
  description?: string;
  size?: keyof typeof MAX_WIDTH;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-1 bg-paper lg:bg-white">
      <BrandPanel />

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-8 lg:py-16">
        <div className={`w-full ${MAX_WIDTH[size]} animate-fade-in`}>
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo />
          </div>
          <div className="space-y-6 rounded-2xl bg-white p-6 shadow-card ring-1 ring-line sm:p-8 lg:rounded-none lg:p-0 lg:shadow-none lg:ring-0">
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink lg:text-3xl">{title}</h1>
              {description && <p className="mt-1.5 text-sm text-stone-600 lg:text-[15px]">{description}</p>}
            </div>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

function BrandPanel() {
  return (
    <aside className="hidden w-[44%] max-w-xl shrink-0 lg:block">
      {/* Sticky so the message stays put while a long form (register) scrolls. */}
      <div className="sticky top-0 flex h-screen flex-col overflow-y-auto bg-brand-950 px-12 py-10 text-white xl:px-16">
        <Logo inverse />

        <div className="my-auto max-w-md py-12">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-saffron">For Instagram &amp; WhatsApp sellers</p>
          <p className="mt-4 font-display text-4xl font-semibold leading-[1.08] tracking-[-0.03em] xl:text-[2.75rem]">
            Your store, live in minutes.
          </p>
          <p className="mt-4 leading-relaxed text-white/65">
            Products, checkout and orders in one place, built around how Nigerians already buy online.
          </p>

          <ul className="mt-10 space-y-6">
            {SELLING_POINTS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/[0.07] ring-1 ring-white/10">
                  <Icon className="h-[18px] w-[18px] text-brand-300" />
                </span>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-white/55">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-white/40">© {new Date().getFullYear()} StoreHike. All rights reserved.</p>
      </div>
    </aside>
  );
}
