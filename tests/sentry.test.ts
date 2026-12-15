import { describe, expect, it } from "vitest";
import type { ErrorEvent } from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry";

function event(fields: Partial<ErrorEvent>): ErrorEvent {
  return { type: undefined, ...fields };
}

describe("sentry beforeSend", () => {
  it("drops Node's own warnings and Auth.js wrong-password logs", () => {
    const nodeWarning = event({
      message: "(node:8) ExperimentalWarning: vm.USE_MAIN_CONTEXT_DEFAULT_LOADER is an experimental feature",
    });
    const wrongPassword = event({ exception: { values: [{ type: "CredentialsSignin", value: "Read more at https://errors.authjs.dev" }] } });
    expect(sentryOptions.beforeSend(nodeWarning)).toBeNull();
    expect(sentryOptions.beforeSend(wrongPassword)).toBeNull();
  });

  it("keeps real errors, including ones that mention warnings", () => {
    const crash = event({ exception: { values: [{ type: "Error", value: "Sentry test error" }] } });
    const logged = event({ message: "checkRateLimit: Redis unavailable, allowing login request" });
    const mentionsWarning = event({ message: "Paystack returned a Warning: account inactive" });
    expect(sentryOptions.beforeSend(crash)).toBe(crash);
    expect(sentryOptions.beforeSend(logged)).toBe(logged);
    expect(sentryOptions.beforeSend(mentionsWarning)).toBe(mentionsWarning);
  });
});
