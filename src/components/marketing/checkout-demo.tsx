"use client";

import { useId, useState } from "react";
import { Banknote, ChevronDown, CreditCard, Landmark, Lock } from "lucide-react";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/cn";
import { DEMO_PRODUCTS, ProductImage } from "@/components/marketing/mockups";

// Example zones a seller might configure, fees are illustrative.
const ZONES = [
  { state: "Lagos", fee: 2500 },
  { state: "Oyo", fee: 3000 },
  { state: "FCT Abuja", fee: 4000 },
  { state: "Rivers", fee: 4500 },
  { state: "Kano", fee: 5000 },
];

const METHODS = [
  { id: "card", label: "Card", sub: "via Paystack", icon: CreditCard },
  { id: "transfer", label: "Transfer", sub: "Auto-confirmed", icon: Landmark },
  { id: "cod", label: "On delivery", sub: "Pay the rider", icon: Banknote },
] as const;

type Method = (typeof METHODS)[number]["id"];

const CART = [DEMO_PRODUCTS[0], DEMO_PRODUCTS[2]];
const SUBTOTAL = CART.reduce((sum, p) => sum + p.price, 0);

export function CheckoutDemo() {
  const [state, setState] = useState(ZONES[0].state);
  const [method, setMethod] = useState<Method>("card");
  const stateId = useId();

  const fee = ZONES.find((z) => z.state === state)!.fee;
  const total = SUBTOTAL + fee;

  return (
    <div className="overflow-hidden rounded-xl bg-white text-sm shadow-float">
      <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3">
        <p className="font-semibold text-ink">Checkout</p>
        <p className="flex items-center gap-1 text-xs text-stone-500">
          <Lock className="h-3 w-3" /> Secure
        </p>
      </div>

      <div className="space-y-5 p-5">
        <ul className="space-y-3">
          {CART.map((p) => (
            <li key={p.name} className="flex items-center gap-3">
              <ProductImage src={p.image} className="h-10 w-10 shrink-0" />
              <span className="flex-1 truncate text-ink">{p.name}</span>
              <span className="tabular-nums text-stone-700">{formatNaira(p.price)}</span>
            </li>
          ))}
        </ul>

        <div>
          <label htmlFor={stateId} className="text-xs font-medium text-stone-600">
            Delivery state
          </label>
          <div className="relative mt-1.5">
            <select
              id={stateId}
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full appearance-none rounded-lg border border-stone-300 bg-white py-2 pl-3 pr-9 text-ink transition-colors hover:border-stone-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              {ZONES.map((z) => (
                <option key={z.state} value={z.state}>
                  {z.state}: {formatNaira(z.fee)} delivery
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
          </div>
        </div>

        <fieldset>
          <legend className="text-xs font-medium text-stone-600">Payment method</legend>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {METHODS.map((m) => {
              const selected = method === m.id;
              return (
                <label
                  key={m.id}
                  className={cn(
                    "relative flex cursor-pointer flex-col gap-1 rounded-lg border p-2.5 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand-600/30",
                    selected ? "border-brand-600 bg-brand-50/60" : "border-stone-200 hover:border-stone-300"
                  )}
                >
                  <input
                    type="radio"
                    name="demo-payment"
                    value={m.id}
                    checked={selected}
                    onChange={() => setMethod(m.id)}
                    className="sr-only"
                  />
                  <m.icon className={cn("h-4 w-4", selected ? "text-brand-700" : "text-stone-400")} />
                  <span className="text-[13px] font-medium leading-tight text-ink">{m.label}</span>
                  <span className="text-[11px] leading-tight text-stone-500">{m.sub}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <MethodDetail method={method} total={total} />

        <dl className="space-y-1.5 border-t border-stone-100 pt-4">
          <div className="flex justify-between text-stone-600">
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{formatNaira(SUBTOTAL)}</dd>
          </div>
          <div className="flex justify-between text-stone-600">
            <dt>Delivery to {state}</dt>
            <dd className="tabular-nums">{formatNaira(fee)}</dd>
          </div>
          <div className="flex justify-between pt-1 text-base font-semibold text-ink">
            <dt>Total</dt>
            <dd className="tabular-nums" aria-live="polite">
              {formatNaira(total)}
            </dd>
          </div>
        </dl>

        <div className="rounded-lg bg-ink py-2.5 text-center font-medium text-white">
          {method === "card" ? `Pay ${formatNaira(total)}` : "Place order"}
        </div>
      </div>
    </div>
  );
}

function MethodDetail({ method, total }: { method: Method; total: number }) {
  if (method === "transfer") {
    return (
      <div className="rounded-lg bg-stone-50 p-3 text-xs text-stone-600 ring-1 ring-stone-200/70">
        <p>
          Transfer exactly <span className="font-semibold text-ink">{formatNaira(total)}</span> to the account created for
          this order:
        </p>
        <p className="mt-1.5 font-mono text-[15px] font-semibold tracking-wider text-ink">9928 4410 37</p>
        <p className="mt-0.5">Wema Bank · confirmed automatically</p>
      </div>
    );
  }
  return (
    <p className="rounded-lg bg-stone-50 p-3 text-xs text-stone-600 ring-1 ring-stone-200/70">
      {method === "card"
        ? "Pay securely with your debit card on Paystack's checkout."
        : "No payment now. Pay the rider in cash when your order arrives."}
    </p>
  );
}
