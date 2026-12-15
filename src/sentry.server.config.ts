import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry";

Sentry.init({
  ...sentryOptions,
  // Most failures here are caught and logged rather than thrown (a failed email, an
  // unreachable Redis, a webhook that couldn't be processed), so console.error is reported too.
  integrations: [Sentry.captureConsoleIntegration({ levels: ["error"] })],
});
