import { Check, Copy } from "lucide-react";
import { formatNaira } from "@/lib/format";
import { SectionIntro } from "@/components/marketing/section-intro";
import { DEMO_STORE } from "@/components/marketing/mockups";

const STORE_LINK = `storehike.site/shop/${DEMO_STORE.slug}`;

const STEPS = [
  {
    title: "Create your store",
    body: "Sign up, name your store and add your first products. No code, no designer, no waiting.",
    artifact: <CreateArtifact />,
  },
  {
    title: "Share your store link",
    body: "Put it in your Instagram bio, WhatsApp status and anywhere you already talk to customers.",
    artifact: <ShareArtifact />,
  },
  {
    title: "Receive orders and fulfil them",
    body: "Orders arrive paid or ready for delivery. Pack, ship and update the customer from one dashboard.",
    artifact: <OrderArtifact />,
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-16 border-y border-line bg-paper py-20 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionIntro
            eyebrow="How it works"
            title="From sign-up to first order in three steps."
            className="max-w-xl"
          />
          <p className="reveal max-w-sm text-[15px] leading-relaxed text-stone-600 lg:pb-1.5">
            Most sellers set up on a phone between customer chats. If you can post on Instagram, you can run a StoreHike
            store.
          </p>
        </div>

        <ol className="mt-12 grid overflow-hidden rounded-2xl bg-line ring-1 ring-line sm:mt-14 md:grid-cols-3 md:gap-px">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="flex flex-col border-t border-line bg-white p-6 first:border-t-0 sm:p-8 md:border-t-0"
            >
              {/* Reveal the content, not the cell, so the grid lines never show through. */}
              <div className="reveal flex flex-1 flex-col">
                <span className="font-mono text-xs text-brand-700">0{i + 1}</span>
                <h3 className="mt-3 font-display text-xl font-semibold tracking-tight text-ink">{step.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-stone-600">{step.body}</p>
                <div className="mt-8 md:mt-auto md:pt-8">{step.artifact}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function CreateArtifact() {
  return (
    <div className="space-y-2 rounded-xl bg-stone-50 p-4 text-xs ring-1 ring-stone-200/70">
      <p className="font-medium text-stone-500">Store name</p>
      <p className="rounded-md bg-white px-3 py-2 text-[13px] text-ink ring-1 ring-stone-200">{DEMO_STORE.name}</p>
      <p className="flex items-center gap-1.5 pt-1 text-stone-600">
        <Check className="h-3.5 w-3.5 text-brand-600" strokeWidth={3} />
        <span className="truncate">
          storehike.site/shop/<span className="font-semibold text-ink">{DEMO_STORE.slug}</span> is available
        </span>
      </p>
    </div>
  );
}

function ShareArtifact() {
  return (
    <div className="space-y-3 rounded-xl bg-stone-50 p-4 text-xs ring-1 ring-stone-200/70">
      <div className="flex items-center gap-2 rounded-md bg-white py-1.5 pl-3 pr-1.5 ring-1 ring-stone-200">
        <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{STORE_LINK}</span>
        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-ink px-2 py-1 text-[11px] font-medium text-white">
          <Copy className="h-3 w-3" /> Copy
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 text-stone-600">
        {["Instagram bio", "WhatsApp status", "TikTok", "X"].map((place) => (
          <span key={place} className="rounded-full bg-white px-2.5 py-1 ring-1 ring-stone-200">
            {place}
          </span>
        ))}
      </div>
    </div>
  );
}

function OrderArtifact() {
  return (
    <div className="rounded-xl bg-stone-50 p-4 text-xs ring-1 ring-stone-200/70">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-ink">ORD-N3PD8W</p>
        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-medium text-brand-700 ring-1 ring-inset ring-brand-600/15">
          Paid
        </span>
      </div>
      <p className="mt-1 text-stone-600">Funke Adeyemi · Ibadan, Oyo</p>
      <div className="mt-3 flex items-center justify-between border-t border-stone-200/70 pt-3">
        <span className="font-display text-base font-semibold tabular-nums text-ink">{formatNaira(12800)}</span>
        <span className="rounded-md bg-brand-600 px-2.5 py-1 text-[11px] font-medium text-white">Mark as shipped</span>
      </div>
    </div>
  );
}
