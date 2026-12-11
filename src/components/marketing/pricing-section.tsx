"use client";

import { useState } from "react";
import { Check, ChevronDown, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionIntro } from "@/components/marketing/section-intro";
import { CYCLE_LABEL, CYCLE_DISCOUNT, CYCLE_MONTHS, cycleAmount, type Cycle } from "@/lib/billing-cycles";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/cn";

type Plan = {
  name: string;
  tagline: string;
  monthlyPrice: number | null; // null = Free
  productLimit: string;
  adds: string[]; // features new at this tier; each plan includes every lower plan's features
  popular?: boolean;
};

const PLANS: Plan[] = [
  {
    name: "Free",
    tagline: "Try StoreHike at no cost.",
    monthlyPrice: null,
    productLimit: "Up to 10 products",
    adds: [
      "One online store",
      "Manage orders & customers",
      "Cash on delivery & bank transfer",
      "Customizable store link",
      "Logo and accent colour branding",
      "Sales overview & low-stock alerts",
      "CSV product import",
      "Search-engine friendly storefront",
    ],
  },
  {
    name: "Lite",
    tagline: "For sellers ready to leave DMs behind.",
    monthlyPrice: 3900,
    productLimit: "Up to 20 products",
    adds: [
      "Card payments via Paystack",
      "Bank transfers confirmed automatically",
      "WhatsApp order messaging",
    ],
  },
  {
    name: "Basic",
    tagline: "For a growing catalogue.",
    monthlyPrice: 5200,
    productLimit: "Up to 100 products",
    adds: [
      "Product variants (size, colour, etc.)",
      "Storefront font choice",
      "Printable order invoices",
      "Shipping zones by state",
    ],
  },
  {
    name: "Growth",
    tagline: "For sellers scaling up.",
    monthlyPrice: 7600,
    productLimit: "Up to 1,000 products",
    adds: [
      "Discount codes",
      "CSV product export",
      "Cross-device cart sync for customers",
      "Priority email support",
    ],
    popular: true,
  },
  {
    name: "Business",
    tagline: "For established stores.",
    monthlyPrice: 11000,
    productLimit: "Unlimited products",
    adds: ["Staff accounts", "Advanced analytics", "Fastest-priority support"],
  },
];

const [FREE_PLAN, ...PAID_PLANS] = PLANS;
const CYCLES = Object.keys(CYCLE_LABEL) as Cycle[];

export function PricingSection() {
  const [cycle, setCycle] = useState<Cycle>("MONTHLY");
  const [showCompare, setShowCompare] = useState(false);

  return (
    <section id="pricing" className="scroll-mt-16 bg-white py-20 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionIntro
            eyebrow="Pricing"
            title="Start free. Upgrade as your catalogue grows."
            description="Every plan includes a hosted storefront, checkout and order dashboard. Prices in naira."
            className="max-w-xl"
          />
          <CycleSelector cycle={cycle} onChange={setCycle} />
        </div>

        <div className="reveal mt-12 grid overflow-hidden rounded-2xl bg-line ring-1 ring-line sm:grid-cols-2 sm:gap-px lg:grid-cols-4">
          {PAID_PLANS.map((plan) => (
            <PlanColumn key={plan.name} plan={plan} previous={PLANS[PLANS.indexOf(plan) - 1].name} cycle={cycle} />
          ))}
        </div>

        <div className="reveal mt-4 flex flex-col gap-6 rounded-2xl bg-paper p-6 ring-1 ring-line sm:p-8 lg:flex-row lg:items-center lg:gap-10">
          <div className="shrink-0 lg:w-56">
            <h3 className="font-display text-xl font-semibold tracking-tight text-ink">{FREE_PLAN.name}</h3>
            <p className="mt-1 text-sm text-stone-600">
              {FREE_PLAN.tagline} {FREE_PLAN.productLimit}.
            </p>
          </div>
          <ul className="grid flex-1 gap-x-6 gap-y-2 text-sm text-stone-700 sm:grid-cols-2">
            {FREE_PLAN.adds.map((feature) => (
              <li key={feature} className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" strokeWidth={2.5} />
                {feature}
              </li>
            ))}
          </ul>
          <Button href="/register" variant="secondary" size="lg" className="shrink-0">
            Start for free
          </Button>
        </div>

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => setShowCompare((v) => !v)}
            aria-expanded={showCompare}
            aria-controls="plan-comparison"
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-stone-100"
          >
            {showCompare ? "Hide" : "Compare all"} plan features
            <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", showCompare && "rotate-180")} />
          </button>
        </div>

        {showCompare && <ComparisonTable />}
      </div>
    </section>
  );
}

function CycleSelector({ cycle, onChange }: { cycle: Cycle; onChange: (c: Cycle) => void }) {
  return (
    <fieldset className="reveal w-full shrink-0 sm:w-auto">
      <legend className="sr-only">Billing period</legend>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1">
        {CYCLES.map((c) => {
          const selected = cycle === c;
          return (
            <label
              key={c}
              className={cn(
                "flex cursor-pointer flex-col items-center rounded-lg px-4 py-2 text-center transition-all duration-150 has-focus-visible:ring-2 has-focus-visible:ring-brand-600/40",
                selected ? "bg-white text-ink shadow-card" : "text-stone-600 hover:text-ink"
              )}
            >
              <input
                type="radio"
                name="billing-cycle"
                value={c}
                checked={selected}
                onChange={() => onChange(c)}
                className="sr-only"
              />
              <span className="text-sm font-medium">{CYCLE_LABEL[c]}</span>
              <span className={cn("text-[11px]", CYCLE_DISCOUNT[c] ? "text-brand-700" : "text-stone-500")}>
                {CYCLE_DISCOUNT[c] ? `Save ${CYCLE_DISCOUNT[c] * 100}%` : "Flexible"}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function PlanColumn({ plan, previous, cycle }: { plan: Plan; previous: string; cycle: Cycle }) {
  const monthly = plan.monthlyPrice!;
  const effectiveMonthly = monthly * (1 - CYCLE_DISCOUNT[cycle]);
  const dark = plan.popular;

  return (
    <div
      className={cn(
        "flex flex-col border-t border-line p-6 first:border-t-0 sm:border-t-0 sm:p-7",
        dark ? "bg-ink text-white" : "bg-white"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className={cn("font-display text-xl font-semibold tracking-tight", dark ? "text-white" : "text-ink")}>
          {plan.name}
        </h3>
        {dark && (
          <span className="rounded-full bg-saffron px-2 py-0.5 text-[11px] font-semibold text-ink">Most popular</span>
        )}
      </div>
      <p className={cn("mt-1 min-h-10 text-sm", dark ? "text-white/65" : "text-stone-600")}>{plan.tagline}</p>

      <div className="mt-5">
        <p className="flex items-baseline gap-2">
          <span
            key={cycle}
            className={cn("animate-fade-in font-display text-4xl font-semibold tabular-nums tracking-[-0.03em]", dark ? "text-white" : "text-ink")}
          >
            {formatNaira(effectiveMonthly)}
          </span>
          <span className={cn("text-sm", dark ? "text-white/60" : "text-stone-500")}>/month</span>
        </p>
        <p className={cn("mt-1 h-5 text-xs", dark ? "text-white/60" : "text-stone-500")}>
          {cycle === "MONTHLY" ? (
            "Billed monthly"
          ) : (
            <>
              <span className="line-through">{formatNaira(monthly)}</span> · {formatNaira(cycleAmount(monthly, cycle))} every{" "}
              {CYCLE_MONTHS[cycle]} months
            </>
          )}
        </p>
      </div>

      <p
        className={cn(
          "mt-5 rounded-lg px-3 py-2 text-sm font-medium",
          dark ? "bg-white/10 text-white" : "bg-stone-50 text-ink ring-1 ring-stone-200/70"
        )}
      >
        {plan.productLimit}
      </p>

      <Button href="/register" variant={dark ? "primary" : "secondary"} className="mt-4 w-full">
        Choose {plan.name}
      </Button>

      <p className={cn("mt-6 text-xs font-medium", dark ? "text-white/55" : "text-stone-500")}>
        Everything in {previous}, plus:
      </p>
      <ul className={cn("mt-3 space-y-2.5 text-sm", dark ? "text-white/85" : "text-stone-700")}>
        {plan.adds.map((feature) => (
          <li key={feature} className="flex gap-2">
            <Check className={cn("mt-0.5 h-4 w-4 shrink-0", dark ? "text-saffron" : "text-brand-600")} strokeWidth={2.5} />
            {feature}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ComparisonTable() {
  const rows = PLANS.flatMap((plan, tier) => plan.adds.map((feature) => ({ feature, tier })));

  return (
    <div id="plan-comparison" className="mt-6 animate-fade-in overflow-x-auto rounded-2xl ring-1 ring-line">
      <table className="w-full min-w-[680px] text-left text-sm">
        <caption className="sr-only">Features included in each plan</caption>
        <thead>
          <tr className="border-b border-line bg-paper">
            <th scope="col" className="sticky left-0 bg-paper px-5 py-4 font-medium text-stone-500">
              Feature
            </th>
            {PLANS.map((plan) => (
              <th
                key={plan.name}
                scope="col"
                className={cn("px-4 py-4 text-center font-semibold text-ink", plan.popular && "bg-brand-50")}
              >
                {plan.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          <tr>
            <th scope="row" className="sticky left-0 bg-white px-5 py-3 font-medium text-ink">
              Products
            </th>
            {PLANS.map((plan) => (
              <td key={plan.name} className={cn("px-4 py-3 text-center text-stone-700", plan.popular && "bg-brand-50/50")}>
                {plan.productLimit.replace("Up to ", "")}
              </td>
            ))}
          </tr>
          {rows.map((row) => (
            <tr key={row.feature}>
              <th scope="row" className="sticky left-0 bg-white px-5 py-3 font-normal text-stone-700">
                {row.feature}
              </th>
              {PLANS.map((plan, tier) => (
                <td key={plan.name} className={cn("px-4 py-3 text-center", plan.popular && "bg-brand-50/50")}>
                  {tier >= row.tier ? (
                    <Check className="mx-auto h-4 w-4 text-brand-600" strokeWidth={2.5} aria-label="Included" />
                  ) : (
                    <Minus className="mx-auto h-4 w-4 text-stone-300" aria-label="Not included" />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
