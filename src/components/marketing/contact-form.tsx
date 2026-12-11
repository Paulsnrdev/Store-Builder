"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { sendContactMessage, type ContactState } from "@/lib/actions/contact";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const initialState: ContactState = {};

export function ContactForm() {
  const [state, formAction, pending] = useActionState(sendContactMessage, initialState);

  if (state.sent) {
    return (
      <div role="status" className="flex gap-3 rounded-xl bg-brand-50 p-5 ring-1 ring-brand-100">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
        <div>
          <p className="font-medium text-ink">Message sent</p>
          <p className="mt-0.5 text-sm text-stone-600">Thanks for reaching out. We&apos;ll reply to the email you gave us.</p>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4 rounded-2xl bg-paper p-5 ring-1 ring-line sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="block text-sm font-medium text-stone-700">
            Your name
          </label>
          <Input id="contact-name" name="name" required autoComplete="name" defaultValue={state.values?.name} className="mt-1" />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-sm font-medium text-stone-700">
            Email
          </label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@email.com"
            defaultValue={state.values?.email}
            className="mt-1"
          />
        </div>
      </div>
      <div>
        <label htmlFor="contact-message" className="block text-sm font-medium text-stone-700">
          How can we help?
        </label>
        <Textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          placeholder="Include your store link if it's about a specific store."
          defaultValue={state.values?.message}
          className="mt-1"
        />
      </div>

      {/* Spam trap: hidden from people and screen readers, filled in by bots. */}
      <div aria-hidden="true" className="hidden">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Sending..." : "Send message"}
      </Button>
    </form>
  );
}
