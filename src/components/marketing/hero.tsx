import { ArrowRight, ArrowUpRight, Check, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatNaira } from "@/lib/format";
import { BrowserFrame, DEMO_PRODUCTS, DEMO_STORE, PhoneFrame, StatusPill, Swatch } from "@/components/marketing/mockups";

const PROOF_POINTS = ["Free plan available", "Paystack, transfer & pay on delivery", "No code or designer needed"];

export function Hero() {
  return (
    <section className="relative">
      <div className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pt-16 lg:pb-24 lg:pt-20">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 text-sm font-medium text-brand-800 animate-slide-up">
              <span className="flex h-3 overflow-hidden rounded-xs ring-1 ring-brand-900/10" aria-hidden="true">
                <span className="w-1.5 bg-brand-600" />
                <span className="w-1.5 bg-white" />
                <span className="w-1.5 bg-brand-600" />
              </span>
              Built for Instagram &amp; WhatsApp sellers in Nigeria
            </p>
            <h1
              className="mt-5 font-display text-4xl font-semibold leading-[1.04] tracking-[-0.035em] text-ink animate-slide-up sm:text-5xl lg:text-[3.5rem]"
              style={{ animationDelay: "60ms" }}
            >
              Stop taking orders in the DMs.{" "}
              <span className="text-brand-700">Start running a real store.</span>
            </h1>
          </div>

          <div className="animate-slide-up lg:col-span-5 lg:pb-1.5" style={{ animationDelay: "120ms" }}>
            <p className="text-[17px] leading-relaxed text-stone-600">
              StoreHike gives you a storefront at your own link, a checkout that takes card, bank transfer or cash on
              delivery, and one dashboard for every order, all set up in minutes.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button href="/register" size="lg" className="group">
                Create your store
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
              <Button href="/marketplace" size="lg" variant="secondary">
                Browse live stores
              </Button>
            </div>
          </div>
        </div>

        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone-600 animate-slide-up" style={{ animationDelay: "160ms" }}>
          {PROOF_POINTS.map((point) => (
            <li key={point} className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-brand-600" strokeWidth={2.5} />
              {point}
            </li>
          ))}
        </ul>

        <div className="mt-12 animate-fade-in sm:mt-14" style={{ animationDelay: "200ms" }}>
          <HeroShowcase />
        </div>
      </div>
    </section>
  );
}

function HeroShowcase() {
  return (
    <div
      className="relative overflow-hidden rounded-2xl bg-brand-950 px-5 pb-24 pt-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:px-8 md:px-10 md:pb-14 md:pt-12"
      style={{
        backgroundImage: "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)",
        backgroundSize: "22px 22px",
      }}
    >
      <div className="hidden md:block md:w-[76%] lg:w-[74%]">
        <DashboardPreview />
      </div>

      <div className="mx-auto w-60 md:absolute md:right-8 md:top-20 md:mx-0 md:w-44 lg:right-12 lg:w-56">
        <StorefrontPhone />
      </div>

      <OrderToast />
    </div>
  );
}

const RECENT_ORDERS = [
  { id: "ORD-7KQ2MX", customer: "Chioma Okafor", total: 32000, status: "Paid", method: "Paystack" },
  { id: "ORD-4HX9TB", customer: "Ibrahim Sule", total: 18000, status: "Pending", method: "Bank transfer" },
  { id: "ORD-N3PD8W", customer: "Funke Adeyemi", total: 12800, status: "Shipped", method: "Pay on delivery" },
  { id: "ORD-2RFM6C", customer: "Emeka Obi", total: 24500, status: "Delivered", method: "Paystack" },
] as const;

const WEEK = [38, 52, 44, 70, 58, 86, 64];
const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const DASHBOARD_NAV = ["Overview", "Orders", "Products", "Customers", "Shipping", "Discounts"];

function DashboardPreview() {
  return (
    <BrowserFrame url="storehike.site/dashboard">
      <div className="flex text-[12px]">
        <aside className="hidden w-40 shrink-0 border-r border-stone-100 bg-stone-50/60 p-3 lg:block">
          <div className="flex items-center gap-2 px-1.5 pb-3">
            <Swatch name="adire" className="h-6 w-6 rounded-full" />
            <span className="truncate font-semibold text-ink">{DEMO_STORE.name}</span>
          </div>
          <ul className="space-y-0.5">
            {DASHBOARD_NAV.map((item, i) => (
              <li
                key={item}
                className={`flex items-center justify-between rounded-md px-2 py-1.5 ${
                  i === 0 ? "bg-white font-medium text-ink shadow-card" : "text-stone-500"
                }`}
              >
                {item}
                {item === "Orders" && (
                  <span className="rounded-full bg-brand-600 px-1.5 text-[10px] font-medium text-white">6</span>
                )}
              </li>
            ))}
          </ul>
        </aside>

        <div className="min-w-0 flex-1 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] text-stone-500">Overview</p>
              <p className="font-display text-base font-semibold tracking-tight text-ink">Good morning, Adunni</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-brand-700 ring-1 ring-stone-200">
              View store <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-3 divide-x divide-stone-100 rounded-lg ring-1 ring-stone-200/80">
            <Stat label="Revenue this week" value={formatNaira(486500)} note="+18% vs last week" positive />
            <Stat label="Orders" value="38" note="6 ready to ship" />
            <Stat label="Low stock" value="3" note="Restock soon" />
          </dl>

          <div className="mt-4 grid grid-cols-5 gap-4">
            <div className="col-span-3">
              <p className="mb-1.5 text-[11px] font-medium text-stone-500">Recent orders</p>
              <ul className="divide-y divide-stone-100">
                {RECENT_ORDERS.map((order) => (
                  <li key={order.id} className="flex items-center gap-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{order.customer}</p>
                      <p className="truncate text-[10px] text-stone-500">
                        {order.id} · {order.method}
                      </p>
                    </div>
                    <span className="font-medium tabular-nums text-ink">{formatNaira(order.total)}</span>
                    <span className="w-16 text-right">
                      <StatusPill status={order.status} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="col-span-2">
              <p className="mb-1.5 text-[11px] font-medium text-stone-500">Sales, last 7 days</p>
              <div className="flex h-36 items-end gap-1.5 rounded-lg bg-stone-50 p-3">
                {WEEK.map((h, i) => (
                  <div key={i} className="flex h-full flex-1 flex-col items-center gap-1">
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className={`w-full rounded-sm ${i === WEEK.length - 2 ? "bg-brand-600" : "bg-brand-200"}`}
                        style={{ height: `${h}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-stone-400">{DAYS[i]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}

function Stat({ label, value, note, positive }: { label: string; value: string; note: string; positive?: boolean }) {
  return (
    <div className="p-3">
      <dt className="text-[10px] text-stone-500">{label}</dt>
      <dd className="mt-0.5 font-display text-lg font-semibold tabular-nums tracking-tight text-ink">{value}</dd>
      <dd className={`text-[10px] ${positive ? "text-brand-700" : "text-stone-500"}`}>{note}</dd>
    </div>
  );
}

function StorefrontPhone() {
  const [featured, ...more] = DEMO_PRODUCTS;
  return (
    <PhoneFrame>
      <div className="flex aspect-9/19 flex-col pt-7 text-ink">
        <div className="flex items-center justify-between border-b border-stone-100 px-3.5 pb-2">
          <span className="text-[11px] font-semibold">{DEMO_STORE.name}</span>
          <span className="relative">
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="absolute -right-1.5 -top-1.5 flex h-3 w-3 items-center justify-center rounded-full bg-brand-600 text-[7px] font-semibold text-white">
              2
            </span>
          </span>
        </div>
        <div className="flex flex-1 flex-col p-3.5">
          <Swatch name={featured.swatch} className="aspect-[4/3.4] w-full rounded-lg" />
          <p className="mt-2.5 text-[11px] font-medium leading-tight">{featured.name}</p>
          <p className="mt-0.5 text-[12px] font-semibold">
            {formatNaira(featured.price)}{" "}
            <span className="text-[10px] font-normal text-stone-400 line-through">{formatNaira(28000)}</span>
          </p>
          <div className="mt-2 flex gap-1">
            {["S", "M", "L"].map((size) => (
              <span
                key={size}
                className={`flex h-5 w-6 items-center justify-center rounded text-[9px] font-medium ring-1 ${
                  size === "M" ? "bg-ink text-white ring-ink" : "text-stone-600 ring-stone-200"
                }`}
              >
                {size}
              </span>
            ))}
          </div>
          <div className="mt-3 rounded-md bg-ink py-1.5 text-center text-[10px] font-medium text-white">Add to cart</div>
          <p className="mt-1 text-center text-[8px] text-stone-500">Card · Transfer · Pay on delivery</p>

          <p className="mt-auto pt-3 text-[9px] font-medium uppercase tracking-wide text-stone-400">More from this store</p>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {more.map((p) => (
              <Swatch key={p.name} name={p.swatch} className="aspect-square rounded" />
            ))}
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}

function OrderToast() {
  return (
    <div
      role="presentation"
      className="absolute inset-x-5 bottom-5 flex items-center gap-3 rounded-xl bg-white/95 p-3 shadow-float backdrop-blur animate-toast-in md:inset-x-auto md:bottom-6 md:left-6 md:w-80"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
        <ShoppingBag className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1 text-[12px]">
        <p className="flex items-center justify-between gap-2">
          <span className="font-semibold text-ink">New order · ORD-7KQ2MX</span>
          <span className="shrink-0 text-[10px] text-stone-400">now</span>
        </p>
        <p className="truncate text-stone-600">{formatNaira(32000)} paid with Paystack · Lagos</p>
      </div>
    </div>
  );
}
