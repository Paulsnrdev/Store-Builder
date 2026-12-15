"use client";

import { useReportError } from "@/lib/use-report-error";
import { Button } from "@/components/ui/button";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useReportError(error);
  return (
    <div className="flex flex-col items-center justify-center px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-stone-600">
        {error.digest ? `Error reference: ${error.digest}` : "An unexpected error occurred while loading this page."}
      </p>
      <div className="mt-6 flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <Button href="/dashboard" variant="secondary">
          Back to overview
        </Button>
      </div>
    </div>
  );
}
