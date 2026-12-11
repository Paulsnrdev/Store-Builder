import { Check, CheckCheck, Printer, Search, Truck } from "lucide-react";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/cn";
import { CheckoutDemo } from "@/components/marketing/checkout-demo";
import { SectionIntro } from "@/components/marketing/section-intro";
import { BrowserFrame, DEMO_PRODUCTS, DEMO_STORE, StatusPill, Swatch } from "@/components/marketing/mockups";

type Point = { title: string; body: string; plan?: string };

const PAYMENT_POINTS: Point[] = [
  { title: "Paystack payments", plan: "From Lite", body: "Customers pay by card on Paystack's secure checkout." },
  { title: "Bank transfer", body: "Customers pay into your account. From Lite, each order gets its own account number and payment is confirmed automatically." },
  { title: "Cash on delivery", body: "For customers who'd rather pay the rider." },
  { title: "Shipping by state", plan: "From Basic", body: "Set delivery fees per state and they're added at checkout." },
];

const EXTRAS: Point[] = [
  { title: "Discount codes", plan: "From Growth", body: "Run promos for sales seasons and loyal customers." },
  { title: "Printable invoices", plan: "From Basic", body: "A clean invoice for any order, ready to print." },
  { title: "Team accounts", plan: "Business", body: "Invite staff to help manage orders and products." },
  { title: "CSV import & export", body: "Bring your catalogue in from one file. Export is included from Growth." },
  { title: "Your brand", body: "Your logo and theme colour on your storefront, plus a font choice from Basic." },
  { title: "Marketplace listing", body: "Get discovered by shoppers browsing by category." },
];

export function Features() {
  return (
    <section id="features" className="scroll-mt-16 bg-white py-20 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionIntro
          eyebrow="Features"
          title={<>Everything between &ldquo;Is this still available?&rdquo; and &ldquo;Delivered.&rdquo;</>}
          description="StoreHike replaces the screenshots, voice notes and notebook tallies with one system built around how Nigerians actually buy online."
        />

        <div className="mt-16 space-y-20 sm:mt-20 lg:space-y-28">
          <StorefrontBlock />
          <CheckoutBlock />
          <OperationsBlock />
          <ExtrasList />
        </div>
      </div>
    </section>
  );
}

function FeatureLabel({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-xs uppercase tracking-[0.12em] text-stone-500">{children}</p>;
}

function PlanTag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">{children}</span>
  );
}

function FeatureTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h3 className={cn("mt-3 font-display text-2xl font-semibold leading-tight tracking-tight text-ink sm:text-[1.75rem]", className)}>
      {children}
    </h3>
  );
}

function StorefrontBlock() {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
      <div className="reveal lg:col-span-5">
        <FeatureLabel>01 · Storefront &amp; inventory</FeatureLabel>
        <FeatureTitle>A proper store at your own link, with stock that keeps itself honest.</FeatureTitle>
        <p className="mt-4 leading-relaxed text-stone-600">
          List products with photos, categories, variants and prices. Customers browse and search at your StoreHike link,
          and stock is reserved the moment an order is placed, so the last unit can&apos;t be sold twice.
        </p>
        <ul className="mt-6 space-y-2.5 text-[15px] text-stone-700">
          {[
            "Hosted storefront with search and categories",
            "Variants for size, colour and more (from Basic)",
            "Stock reserved at checkout, so nothing is oversold",
            "Low-stock alerts on your dashboard",
          ].map((item) => (
            <li key={item} className="flex gap-2.5">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" strokeWidth={2.5} />
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="reveal relative lg:col-span-7">
        <div className="rounded-2xl bg-paper p-4 pb-14 ring-1 ring-line sm:p-8 sm:pb-16">
          <BrowserFrame url={`storehike.site/shop/${DEMO_STORE.slug}`}>
            <div className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Swatch name="adire" className="h-7 w-7 rounded-full" />
                  <span className="font-display text-sm font-semibold text-ink">{DEMO_STORE.name}</span>
                </div>
                <span className="flex items-center gap-1.5 rounded-md bg-stone-100 px-2.5 py-1 text-[11px] text-stone-500">
                  <Search className="h-3 w-3" /> Search products
                </span>
              </div>
              <div className="mt-4 flex gap-1.5 overflow-hidden text-[11px]">
                {["All", "Adire", "Aso-oke", "Bags", "Kaftans"].map((c, i) => (
                  <span
                    key={c}
                    className={cn("shrink-0 rounded-full px-2.5 py-1", i === 0 ? "bg-ink text-white" : "bg-stone-100 text-stone-600")}
                  >
                    {c}
                  </span>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {DEMO_PRODUCTS.map((p) => (
                  <div key={p.name} className="group">
                    <div className="relative overflow-hidden rounded-md">
                      <Swatch name={p.swatch} className="aspect-square rounded-md transition-transform sm:aspect-4/5 duration-500 group-hover:scale-105" />
                      {p.stock === 0 && (
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-white/90 px-1.5 py-0.5 text-[9px] font-medium text-stone-600">
                          Sold out
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 truncate text-[11px] font-medium text-ink">{p.name}</p>
                    <p className="text-[11px] text-stone-600">{formatNaira(p.price)}</p>
                  </div>
                ))}
              </div>
            </div>
          </BrowserFrame>
        </div>

        <InventoryPanel className="mx-4 -mt-10 sm:mx-8 lg:absolute lg:-bottom-6 lg:-right-4 lg:mx-0 lg:mt-0 lg:w-72" />
      </div>
    </div>
  );
}

function InventoryPanel({ className }: { className?: string }) {
  return (
    <div className={cn("relative rounded-xl bg-white p-4 shadow-float", className)}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-ink">Inventory</p>
        <p className="text-[10px] text-stone-500">Updated live</p>
      </div>
      <ul className="mt-3 space-y-2.5">
        {[...DEMO_PRODUCTS]
          .sort((a, b) => a.stock - b.stock)
          .slice(0, 3)
          .map((p) => (
            <li key={p.name} className="flex items-center gap-2.5 text-[11px]">
              <Swatch name={p.swatch} className="h-7 w-7 shrink-0 rounded" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{p.name}</p>
                <p className="text-stone-500">{p.variants}</p>
              </div>
              <span
                className={cn(
                  "shrink-0 font-medium tabular-nums",
                  p.stock === 0 ? "text-red-600" : p.stock <= 3 ? "text-amber-700" : "text-stone-600"
                )}
              >
                {p.stock === 0 ? "Out of stock" : p.stock <= 3 ? `${p.stock} left` : `${p.stock} in stock`}
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}

function CheckoutBlock() {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
      <div className="reveal lg:order-2 lg:col-span-6">
        <FeatureLabel>02 · Checkout, payments &amp; shipping</FeatureLabel>
        <FeatureTitle>Get paid the way your customers already pay.</FeatureTitle>
        <p className="mt-4 leading-relaxed text-stone-600">
          No more chasing transfer screenshots or arguing over &ldquo;how much to Abuja?&rdquo; Customers choose how to
          pay, delivery is calculated for their state, and the order lands in your dashboard.
        </p>
        <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {PAYMENT_POINTS.map((point) => (
            <div key={point.title} className="border-t border-line pt-4">
              <dt className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-ink">
                {point.title}
                {point.plan && <PlanTag>{point.plan}</PlanTag>}
              </dt>
              <dd className="mt-1 text-sm leading-relaxed text-stone-600">{point.body}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="reveal lg:order-1 lg:col-span-6">
        <div className="rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100 sm:p-8">
          <p className="mb-4 flex items-center gap-2 text-xs font-medium text-brand-800">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
            Try it: change the state or payment method
          </p>
          <div className="mx-auto max-w-md">
            <CheckoutDemo />
          </div>
        </div>
      </div>
    </div>
  );
}

const TIMELINE = [
  { label: "Placed", time: "9:41 AM", done: true },
  { label: "Paid", time: "9:42 AM", done: true },
  { label: "Shipped", time: "Now", done: true },
  { label: "Delivered", time: "", done: false },
];

function OperationsBlock() {
  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="reveal flex flex-col rounded-2xl bg-paper p-6 ring-1 ring-line sm:p-10 lg:col-span-7">
        <FeatureLabel>03 · Order management</FeatureLabel>
        <FeatureTitle>Every order, from placed to delivered.</FeatureTitle>
        <p className="mt-4 max-w-md leading-relaxed text-stone-600">
          See what&apos;s paid, what&apos;s waiting and what needs to ship. Update status as you go, print invoices, and keep
          a full history for every customer.
        </p>

        <div className="min-h-8 flex-1" aria-hidden="true" />
        <div className="rounded-xl bg-white p-5 shadow-float">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-stone-500">ORD-7KQ2MX · Chioma Okafor</p>
              <p className="mt-0.5 font-display text-xl font-semibold tabular-nums tracking-tight text-ink">
                {formatNaira(32000)}
              </p>
            </div>
            <StatusPill status="Shipped" />
          </div>

          <ol className="mt-5 grid grid-cols-4">
            {TIMELINE.map((step, i) => (
              <li key={step.label} className="relative">
                <div className="flex items-center">
                  <span
                    className={cn(
                      "relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                      step.done ? "bg-brand-600 text-white" : "bg-white ring-2 ring-stone-200"
                    )}
                  >
                    {step.done && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                  {i < TIMELINE.length - 1 && (
                    <span className={cn("h-0.5 flex-1", TIMELINE[i + 1].done ? "bg-brand-600" : "bg-stone-200")} />
                  )}
                </div>
                <p className={cn("mt-2 text-xs font-medium", step.done ? "text-ink" : "text-stone-400")}>{step.label}</p>
                <p className="text-[11px] text-stone-500">{step.time || "Pending"}</p>
              </li>
            ))}
          </ol>

          <div className="mt-5 flex flex-wrap gap-2 border-t border-stone-100 pt-4 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-ink px-3 py-1.5 text-white">
              <Truck className="h-3.5 w-3.5" /> Mark as delivered
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-stone-700 ring-1 ring-stone-200">
              <Printer className="h-3.5 w-3.5" /> Print invoice
            </span>
          </div>
        </div>
      </div>

      <div className="reveal flex flex-col rounded-2xl bg-brand-950 p-6 text-white sm:p-10 lg:col-span-5">
        <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-white/50">
          04 · WhatsApp
          <span className="rounded-full bg-white/10 px-2 py-0.5 font-sans text-[11px] font-medium normal-case tracking-normal text-white/70">
            From Lite
          </span>
        </p>
        <h3 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-tight sm:text-[1.75rem]">
          Message customers in one tap.
        </h3>
        <p className="mt-4 leading-relaxed text-white/70">
          Open a WhatsApp chat with any customer straight from their order. The order number and status are already
          typed out.
        </p>

        <div className="min-h-8 flex-1" aria-hidden="true" />
        <div className="overflow-hidden rounded-xl bg-[#efeae2] text-[13px] shadow-float">
          <div className="flex items-center gap-2.5 bg-[#075e54] px-4 py-2.5 text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-[11px] font-semibold">CO</span>
            <div>
              <p className="text-[13px] font-medium leading-tight">Chioma Okafor</p>
              <p className="text-[10px] text-white/70">online</p>
            </div>
          </div>
          <div className="space-y-2 p-3">
            <div className="ml-auto max-w-[85%] rounded-lg rounded-tr-none bg-[#d9fdd3] px-3 py-2 text-[#111b21] shadow-sm">
              Hi Chioma Okafor, this is regarding your order ORD-7KQ2MX (status: Shipped).
              <span className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-[#667781]">
                10:15 <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" />
              </span>
            </div>
            <div className="max-w-[85%] rounded-lg rounded-tl-none bg-white px-3 py-2 text-[#111b21] shadow-sm">
              Thank you! What time should I expect the rider?
              <span className="mt-0.5 block text-right text-[10px] text-[#667781]">10:16</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ExtrasList() {
  return (
    <div>
      <h3 className="reveal font-display text-xl font-semibold tracking-tight text-ink">Also included</h3>
      <dl className="reveal-children mt-6 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
        {EXTRAS.map((extra) => (
          <div key={extra.title} className="border-t border-line py-5">
            <dt className="flex flex-wrap items-center gap-2 text-[15px] font-semibold text-ink">
              {extra.title}
              {extra.plan && <PlanTag>{extra.plan}</PlanTag>}
            </dt>
            <dd className="mt-1 text-sm leading-relaxed text-stone-600">{extra.body}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
