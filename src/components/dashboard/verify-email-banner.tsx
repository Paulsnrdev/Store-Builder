"use client";

import { useActionState } from "react";
import { MailWarning } from "lucide-react";
import { resendVerificationEmail, type ResendVerificationState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";

const initialState: ResendVerificationState = {};

export function VerifyEmailBanner({ email, isPublished }: { email: string; isPublished: boolean }) {
  const [state, formAction, pending] = useActionState(() => resendVerificationEmail(), initialState);

  return (
    <div role="status" className="mb-6 flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
      <MailWarning className="hidden h-5 w-5 shrink-0 text-amber-700 sm:block" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium text-amber-900">Verify your email address</p>
        <p className="mt-0.5 break-words text-amber-800">
          {isPublished ? "Confirm" : "Your store can go live once you confirm"} <strong className="font-medium">{email}</strong>
          {isPublished ? " to keep your account secure." : "."} Check your inbox for the link, or send a new one.
        </p>
        {state.sent && <p className="mt-1 text-brand-700">Sent. Check your inbox (and spam folder).</p>}
        {state.error && <p className="mt-1 text-red-600">{state.error}</p>}
      </div>
      <form action={formAction}>
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>
          {pending ? "Sending..." : "Resend email"}
        </Button>
      </form>
    </div>
  );
}
