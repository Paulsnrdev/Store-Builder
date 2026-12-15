"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";
import { signIn } from "@/auth";
import { requireSession } from "@/lib/store";
import { sendEmail } from "@/lib/email";
import { welcomeSellerEmail, passwordResetEmail, passwordChangedEmail, verifyEmailEmail } from "@/lib/email-templates";
import { createVerificationUrl, VERIFY_IDENTIFIER_PREFIX } from "@/lib/email-verification";
import { NICHE_VALUES } from "@/lib/store-niches";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8),
  storeName: z.string().min(2),
  niche: z.enum(NICHE_VALUES),
});

export type RegisterState = { error?: string };

export async function registerSeller(_prevState: RegisterState, formData: FormData): Promise<RegisterState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    storeName: formData.get("storeName"),
    niche: formData.get("niche"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  if (!(await checkRateLimit("register", await clientIp()))) {
    return { error: "Too many attempts. Try again later." };
  }

  const { name, email, password, storeName, niche } = parsed.data;

  const existing = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const slug = slugify(storeName) || "store";
  if (await prisma.store.findUnique({ where: { slug } })) {
    return { error: "That store name is taken. Please choose another." };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      name,
      email,
      password: passwordHash,
      stores: {
        create: {
          name: storeName,
          slug,
          currency: "NGN",
          niche,
        },
      },
    },
  });

  const verifyUrl = await createVerificationUrl(email);
  await sendEmail({ to: email, ...welcomeSellerEmail({ name, storeName, storeSlug: slug, verifyUrl }) });

  await signIn("credentials", { email, password, redirectTo: "/dashboard" });
  return {};
}

const storeSetupSchema = z.object({ storeName: z.string().min(2), niche: z.enum(NICHE_VALUES) });

/**
 * For a user who's already authenticated (e.g. just signed in with Google for the
 * first time) but has no store yet. Unlike registerSeller, this never touches
 * User/password, it only attaches a Store to the existing session's user.
 */
export async function completeStoreSetup(_prevState: RegisterState, formData: FormData): Promise<RegisterState> {
  const session = await requireSession();

  const parsed = storeSetupSchema.safeParse({ storeName: formData.get("storeName"), niche: formData.get("niche") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const existingStore = await prisma.store.findFirst({ where: { userId: session.user.id } });
  if (existingStore) redirect("/dashboard");

  const slug = slugify(parsed.data.storeName) || "store";
  if (await prisma.store.findUnique({ where: { slug } })) {
    return { error: "That store name is taken. Please choose another." };
  }

  await prisma.store.create({
    data: { userId: session.user.id, name: parsed.data.storeName, slug, currency: "NGN", niche: parsed.data.niche },
  });

  if (session.user.email) {
    await sendEmail({
      to: session.user.email,
      ...welcomeSellerEmail({ name: session.user.name ?? null, storeName: parsed.data.storeName, storeSlug: slug }),
    });
  }

  redirect("/dashboard");
}

export type ForgotPasswordState = { submitted?: boolean; error?: string };

const forgotPasswordSchema = z.object({ email: z.string().trim().toLowerCase().email() });

export async function requestPasswordReset(
  _prevState: ForgotPasswordState,
  formData: FormData
): Promise<ForgotPasswordState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { error: "Enter a valid email address." };

  const { email } = parsed.data;

  // Same response whether rate-limited, missing, or found, so this can't be used to check
  // which emails are registered or to spam a victim's inbox with reset links.
  if (!(await checkRateLimit("passwordReset", email.toLowerCase()))) {
    return { submitted: true };
  }

  const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
  // The token is keyed by the address exactly as stored, since resetPassword looks the user up by it.
  if (user?.email) {
    const token = crypto.randomBytes(32).toString("hex");
    await prisma.verificationToken.deleteMany({ where: { identifier: user.email } });
    await prisma.verificationToken.create({
      data: { identifier: user.email, token, expires: new Date(Date.now() + RESET_TOKEN_TTL_MS) },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    await sendEmail({ to: user.email, ...passwordResetEmail({ resetUrl: `${appUrl}/reset-password/${token}` }) });
  }

  return { submitted: true };
}

export type ResetPasswordState = { error?: string; success?: boolean };

const resetPasswordSchema = z
  .object({ password: z.string().min(8), confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, { message: "Passwords don't match." });

export async function resetPassword(
  token: string,
  _prevState: ResetPasswordState,
  formData: FormData
): Promise<ResetPasswordState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const record = await prisma.verificationToken.findFirst({
    where: { token, NOT: { identifier: { startsWith: VERIFY_IDENTIFIER_PREFIX } } },
  });
  if (!record || record.expires < new Date()) {
    return { error: "This reset link is invalid or has expired. Request a new one." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const existing = await prisma.user.findUnique({ where: { email: record.identifier }, select: { emailVerified: true } });
  const user = await prisma.user.update({
    where: { email: record.identifier },
    // Using a link sent to this address proves the person owns it. passwordChangedAt signs out
    // every existing session, in case the reset is because someone else got in.
    data: { password: passwordHash, emailVerified: existing?.emailVerified ?? new Date(), passwordChangedAt: new Date() },
  });
  await prisma.verificationToken.deleteMany({ where: { identifier: record.identifier } });
  await sendEmail({ to: record.identifier, ...passwordChangedEmail({ name: user.name, changedAt: new Date() }) });

  return { success: true };
}

export type ChangePasswordState = { error?: string; success?: boolean };

const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1), newPassword: z.string().min(8), confirmPassword: z.string() })
  .refine((data) => data.newPassword === data.confirmPassword, { message: "Passwords don't match." });

export async function changePassword(
  _prevState: ChangePasswordState,
  formData: FormData
): Promise<ChangePasswordState> {
  const session = await requireSession();

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user?.password) {
    return { error: "This account signs in with Google and has no password to change." };
  }

  const valid = await bcrypt.compare(parsed.data.currentPassword, user.password);
  if (!valid) return { error: "Current password is incorrect." };

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await prisma.user.update({ where: { id: user.id }, data: { password: passwordHash, passwordChangedAt: new Date() } });
  if (user.email) {
    await sendEmail({ to: user.email, ...passwordChangedEmail({ name: user.name, changedAt: new Date() }) });
    // The change just signed out every session, this one included, so sign this one back in.
    // If that fails, the seller is simply asked to log in again with the new password.
    await signIn("credentials", { email: user.email, password: parsed.data.newPassword, redirect: false }).catch((err) =>
      console.error("changePassword: couldn't renew the session", err)
    );
  }

  return { success: true };
}

export type ResendVerificationState = { sent?: boolean; error?: string };

/** The dashboard banner's "Resend email" button. */
export async function resendVerificationEmail(): Promise<ResendVerificationState> {
  const session = await requireSession();
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, name: true, emailVerified: true },
  });
  if (!user?.email) return { error: "Your account has no email address." };
  if (user.emailVerified) return { error: "Your email is already verified. Refresh the page." };

  if (!(await checkRateLimit("verifyEmail", session.user.id))) {
    return { error: "Too many emails sent. Try again in 15 minutes." };
  }

  const verifyUrl = await createVerificationUrl(user.email);
  const sent = await sendEmail({ to: user.email, ...verifyEmailEmail({ name: user.name, verifyUrl }) });
  if (!sent) return { error: "We couldn't send the email right now. Please try again." };
  return { sent: true };
}
