import { beforeAll, describe, expect, it } from "vitest";
import { dueStoresWhere, isValidStopToken, REMINDER_DAYS } from "@/lib/setup-reminders";

beforeAll(() => {
  process.env.AUTH_SECRET ??= "test-secret";
});

describe("stop-reminder links", () => {
  it("accepts the signature for its own store only", async () => {
    // Signed the same way the email's link is.
    const { createHmac } = await import("node:crypto");
    const token = createHmac("sha256", process.env.AUTH_SECRET!).update("setup-reminders:store_1").digest("base64url");
    expect(isValidStopToken("store_1", token)).toBe(true);
    expect(isValidStopToken("store_2", token)).toBe(false);
    expect(isValidStopToken("store_1", "forged")).toBe(false);
  });
});

describe("which stores are due", () => {
  const now = new Date("2026-12-14T08:00:00Z");

  it("only targets unpublished, unsuspended stores that haven't opted out", () => {
    expect(dueStoresWhere(now)).toMatchObject({ isPublished: false, isSuspended: false, setupRemindersOff: false });
  });

  it("makes each reminder due its own number of days after sign-up", () => {
    const conditions = dueStoresWhere(now).OR as { setupRemindersSent: number; createdAt: { lte: Date } }[];
    expect(conditions).toHaveLength(REMINDER_DAYS.length);
    conditions.forEach((condition, sent) => {
      expect(condition.setupRemindersSent).toBe(sent);
      expect(now.getTime() - condition.createdAt.lte.getTime()).toBe(REMINDER_DAYS[sent] * 24 * 60 * 60 * 1000);
    });
  });
});
