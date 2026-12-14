import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { setupReminderEmail } from "@/lib/email-templates";
import { APP_URL } from "@/lib/email-layout";
import type { Prisma } from "@/generated/prisma/client";

// "Finish setting up your store" emails for stores that haven't gone live.
// Sent by a daily job (.github/workflows/setup-reminders.yml) through
// /api/cron/setup-reminders.

/** Days after the store was created that each reminder becomes due. */
export const REMINDER_DAYS = [1, 3, 7];

const DAY_MS = 24 * 60 * 60 * 1000;
// If the job misses days, a store that's behind catches up one email at a time.
const MIN_GAP_MS = 2 * DAY_MS;
const BATCH_SIZE = 50;
// Resend allows 2 requests a second on the default plan.
const PAUSE_BETWEEN_SENDS_MS = 600;

/** Stores that are owed their next reminder right now. */
export function dueStoresWhere(now: Date): Prisma.StoreWhereInput {
  return {
    isPublished: false,
    isSuspended: false,
    setupRemindersOff: false,
    OR: REMINDER_DAYS.map((days, sent) => ({
      setupRemindersSent: sent,
      createdAt: { lte: new Date(now.getTime() - days * DAY_MS) },
    })),
    AND: [{ OR: [{ lastSetupReminderAt: null }, { lastSetupReminderAt: { lte: new Date(now.getTime() - MIN_GAP_MS) } }] }],
  };
}

// The stop link has to work without signing in, so it carries a signature
// instead: only StoreHike can produce a valid one for a given store.
function signature(storeId: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set.");
  return crypto.createHmac("sha256", secret).update(`setup-reminders:${storeId}`).digest("base64url");
}

export function isValidStopToken(storeId: string, token: string): boolean {
  const expected = Buffer.from(signature(storeId));
  const given = Buffer.from(token);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

function stopQuery(storeId: string): string {
  return `store=${encodeURIComponent(storeId)}&token=${signature(storeId)}`;
}

export async function stopSetupReminders(storeId: string): Promise<void> {
  await prisma.store.updateMany({ where: { id: storeId }, data: { setupRemindersOff: true } });
}

export async function sendDueSetupReminders(now = new Date()): Promise<{ sent: number; failed: number }> {
  const stores = await prisma.store.findMany({
    where: dueStoresWhere(now),
    select: {
      id: true,
      name: true,
      slug: true,
      setupRemindersSent: true,
      lastSetupReminderAt: true,
      bankName: true,
      bankAccountNumber: true,
      paystackPublicKey: true,
      user: { select: { email: true, name: true, emailVerified: true } },
      _count: { select: { products: true } },
    },
    orderBy: { createdAt: "asc" },
    take: BATCH_SIZE,
  });

  let sent = 0;
  let failed = 0;
  for (const store of stores) {
    if (!store.user.email) continue;
    const number = store.setupRemindersSent + 1;

    // Claim the reminder before sending, so two overlapping runs can't both send it.
    const claim = await prisma.store.updateMany({
      where: { id: store.id, setupRemindersSent: store.setupRemindersSent },
      data: { setupRemindersSent: number, lastSetupReminderAt: now },
    });
    if (claim.count === 0) continue;

    if (sent + failed > 0) await new Promise((resolve) => setTimeout(resolve, PAUSE_BETWEEN_SENDS_MS));

    const ok = await sendEmail({
      to: store.user.email,
      ...setupReminderEmail({
        name: store.user.name,
        storeName: store.name,
        storeSlug: store.slug,
        number,
        isLast: number === REMINDER_DAYS.length,
        progress: {
          emailVerified: Boolean(store.user.emailVerified),
          hasProducts: store._count.products > 0,
          hasPayments: Boolean((store.bankName && store.bankAccountNumber) || store.paystackPublicKey),
        },
        stopUrl: `${APP_URL}/reminders/stop?${stopQuery(store.id)}`,
      }),
      // One-click unsubscribe (RFC 8058), shown by Gmail and Yahoo next to the sender.
      headers: {
        "List-Unsubscribe": `<${APP_URL}/api/reminders/unsubscribe?${stopQuery(store.id)}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });

    if (ok) {
      sent++;
    } else {
      failed++;
      // Put the claim back so tomorrow's run tries again.
      await prisma.store.update({
        where: { id: store.id },
        data: { setupRemindersSent: store.setupRemindersSent, lastSetupReminderAt: store.lastSetupReminderAt },
      });
    }
  }

  return { sent, failed };
}
