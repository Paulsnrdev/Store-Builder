"use client";

import { useReportError } from "@/lib/use-report-error";

/** Only shown when the root layout itself fails, so it can't rely on the layout's styles. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useReportError(error);
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "96px 16px" }}>
        <h1 style={{ fontSize: 24, fontWeight: 600 }}>Something went wrong</h1>
        <p style={{ color: "#6b766f" }}>{error.digest ? `Error reference: ${error.digest}` : "Please try again."}</p>
        <button onClick={reset} style={{ marginTop: 16, padding: "8px 16px", borderRadius: 6 }}>
          Try again
        </button>
      </body>
    </html>
  );
}
