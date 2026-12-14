import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { APP_URL } from "@/lib/email-layout";

// Verification tokens share the VerificationToken table with password-reset
// tokens. Their identifier is prefixed so the two can never be mixed up: a
// verification link must not work as a password reset, and requesting a reset
// must not wipe out a pending verification link.
export const VERIFY_IDENTIFIER_PREFIX = "verify-email:";
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

/** Replaces any earlier link for this address, so only the newest email works. */
export async function createVerificationUrl(email: string): Promise<string> {
  const identifier = `${VERIFY_IDENTIFIER_PREFIX}${email}`;
  const token = crypto.randomBytes(32).toString("hex");
  await prisma.verificationToken.deleteMany({ where: { identifier } });
  await prisma.verificationToken.create({ data: { identifier, token, expires: new Date(Date.now() + TOKEN_TTL_MS) } });
  const url = `${APP_URL}/verify-email/${token}`;
  // Lets the flow be tested locally without a Resend account.
  if (process.env.NODE_ENV !== "production") console.info(`Email verification link for ${email}: ${url}`);
  return url;
}

export type VerifyResult = "verified" | "expired" | "invalid";

/**
 * The token is deliberately left in place until it expires. Mail scanners
 * (Outlook Safe Links, corporate gateways) open links before the person does;
 * if the first visit used the token up, the person's own click would then show
 * "invalid". Verifying twice is harmless.
 */
export async function verifyEmailToken(token: string): Promise<VerifyResult> {
  const record = await prisma.verificationToken.findFirst({
    where: { token, identifier: { startsWith: VERIFY_IDENTIFIER_PREFIX } },
  });
  if (!record) return "invalid";
  if (record.expires < new Date()) {
    await prisma.verificationToken.deleteMany({ where: { identifier: record.identifier } });
    return "expired";
  }

  const email = record.identifier.slice(VERIFY_IDENTIFIER_PREFIX.length);
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, emailVerified: true } });
  if (!user) return "invalid";
  if (!user.emailVerified) {
    await prisma.user.update({ where: { id: user.id }, data: { emailVerified: new Date() } });
  }
  return "verified";
}

/** Whether a store's owner has confirmed their email, required before the store can go live. */
export async function isOwnerVerified(ownerId: string): Promise<boolean> {
  const owner = await prisma.user.findUnique({ where: { id: ownerId }, select: { emailVerified: true } });
  return Boolean(owner?.emailVerified);
}
