import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { headers } from "next/headers";

// Same silent-no-op pattern as sendEmail() when RESEND_API_KEY is unset: rate limiting is
// skipped (never blocking) if Upstash isn't configured, so local dev works without an account.
const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN })
    : null;

function makeLimiter(requests: number, window: `${number} ${"s" | "m" | "h"}`) {
  if (!redis) return null;
  return new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(requests, window), prefix: "storehike" });
}

const limiters = {
  login: makeLimiter(8, "5 m"),
  loginIp: makeLimiter(30, "5 m"),
  adminLogin: makeLimiter(5, "5 m"),
  register: makeLimiter(5, "1 h"),
  passwordReset: makeLimiter(3, "15 m"),
  verifyEmail: makeLimiter(3, "15 m"),
  contact: makeLimiter(5, "1 h"),
  // Generous per IP because Nigerian mobile networks put many shoppers behind one address;
  // the per-email cap is what stops checkout being used to flood someone's inbox.
  checkout: makeLimiter(20, "10 m"),
  checkoutEmail: makeLimiter(10, "1 h"),
  discountCheck: makeLimiter(20, "10 m"),
  cartPull: makeLimiter(10, "10 m"),
  cartPush: makeLimiter(120, "10 m"),
  // One alert per failing job per hour, so an outage of the every-5-minutes sweep is one email, not twelve.
  jobFailureAlert: makeLimiter(1, "1 h"),
};

// The admin panel sits behind one shared password, so without Redis it would be open to
// unlimited guessing. Better to lock admins out for the length of an outage.
const FAIL_CLOSED: ReadonlySet<keyof typeof limiters> = new Set(["adminLogin"]);

/** Returns true if the request is allowed, false if it should be rejected. */
export async function checkRateLimit(kind: keyof typeof limiters, identifier: string): Promise<boolean> {
  const limiter = limiters[kind];
  if (!limiter) return true;
  try {
    const { success } = await limiter.limit(`${kind}:${identifier}`);
    return success;
  } catch (err) {
    // Fail open: an unreachable Redis must not take login, sign-up and password reset down
    // with it (it did, when the database was deleted). Logged so the outage is visible.
    const failClosed = FAIL_CLOSED.has(kind);
    console.error(`checkRateLimit: Redis unavailable, ${failClosed ? "refusing" : "allowing"} ${kind} request`, err);
    return !failClosed;
  }
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
