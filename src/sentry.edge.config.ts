import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry";

// The edge runtime only runs the dashboard middleware.
Sentry.init(sentryOptions);
