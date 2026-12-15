"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/**
 * For error boundaries. An error with a digest came from the server and was already reported
 * there (onRequestError), so only browser-side errors are sent from here.
 */
export function useReportError(error: Error & { digest?: string }) {
  useEffect(() => {
    if (!error.digest) Sentry.captureException(error);
  }, [error]);
}
