import type { ErrorEvent } from "@sentry/nextjs";

// Logged as errors but not failures, and console.error is reported (see sentry.server.config.ts):
const EXPECTED_ERRORS = [
  // Auth.js logs every wrong password.
  /CredentialsSignin/,
  // Node prints its own warnings to stderr, e.g. "(node:8) ExperimentalWarning: vm.USE_MAIN_CONTEXT..."
  /\(node:\d+\) \w*Warning:/,
];

function isExpected(event: ErrorEvent): boolean {
  const texts = [event.message, ...(event.exception?.values ?? []).map((value) => `${value.type}: ${value.value}`)];
  return texts.some((text) => text && EXPECTED_ERRORS.some((pattern) => pattern.test(text)));
}

/** Shared by the server, edge and browser SDKs. Errors only: no tracing, replays or personal data. */
export const sentryOptions = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  // Local dev errors show in the terminal already.
  enabled: process.env.NODE_ENV === "production",
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
  sendDefaultPii: false,
  beforeSend(event: ErrorEvent) {
    return isExpected(event) ? null : event;
  },
};
