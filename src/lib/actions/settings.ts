"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { uploadedImageUrl } from "@/lib/image-url";
import { prisma } from "@/lib/prisma";
import { getCurrentStore } from "@/lib/store";
import { hasFeature } from "@/lib/plan-features";
import { NICHE_VALUES } from "@/lib/store-niches";
import { resolveBankAccount } from "@/lib/paystack";
import { isOwnerVerified } from "@/lib/email-verification";
import { auth } from "@/auth";

const settingsSchema = z.object({
  name: z.string().min(1),
  niche: z.enum(NICHE_VALUES),
  phone: z.string().nullable().optional(),
  whatsappNumber: z.string().nullable().optional(),
  email: z.string().email().nullable().or(z.literal("")).optional(),
  address: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  logoUrl: uploadedImageUrl.nullable().optional(),
  bannerUrl: uploadedImageUrl.nullable().optional(),
  themeColor: z.string().nullable().optional(),
  themeFont: z.string().nullable().optional(),
  socialInstagram: z.string().nullable().optional(),
  socialFacebook: z.string().nullable().optional(),
  socialTwitter: z.string().nullable().optional(),
  socialTiktok: z.string().nullable().optional(),
  announcementText: z.string().nullable().optional(),
  announcementEnabled: z.coerce.boolean().default(false),
  bankName: z.string().nullable().optional(),
  bankCode: z.string().nullable().optional(),
  bankAccountNumber: z.string().nullable().optional(),
  paystackPublicKey: z.string().nullable().optional(),
  isPublished: z.coerce.boolean().default(false),
});

export type SettingsFormState = { error?: string; success?: boolean };

export async function updateStoreSettings(_prev: SettingsFormState, formData: FormData): Promise<SettingsFormState> {
  const store = await getCurrentStore();

  const parsed = settingsSchema.safeParse({
    name: formData.get("name"),
    niche: formData.get("niche"),
    phone: formData.get("phone") || null,
    whatsappNumber: formData.get("whatsappNumber") || null,
    email: formData.get("email") || null,
    address: formData.get("address") || null,
    description: formData.get("description") || null,
    logoUrl: formData.get("logoUrl") || null,
    bannerUrl: formData.get("bannerUrl") || null,
    themeColor: formData.get("themeColor") || null,
    themeFont: formData.get("themeFont") || null,
    socialInstagram: formData.get("socialInstagram") || null,
    socialFacebook: formData.get("socialFacebook") || null,
    socialTwitter: formData.get("socialTwitter") || null,
    socialTiktok: formData.get("socialTiktok") || null,
    announcementText: formData.get("announcementText") || null,
    announcementEnabled: formData.get("announcementEnabled") === "on",
    bankName: formData.get("bankName") || null,
    bankCode: formData.get("bankCode") || null,
    bankAccountNumber: formData.get("bankAccountNumber") || null,
    paystackPublicKey: formData.get("paystackPublicKey") || null,
    isPublished: formData.get("isPublished") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const data = parsed.data;

  // Only going live is gated: stores that were published before verification
  // existed stay up, and saving their settings keeps them published.
  if (data.isPublished && !store.isPublished && !(await isOwnerVerified(store.userId))) {
    const session = await auth();
    return {
      error:
        session?.user?.id === store.userId
          ? "Verify your email before you publish your store. Use the Resend button at the top of the page if you need a new link."
          : "The store owner needs to verify their email before the store can go live.",
    };
  }

  // Payout and payment details decide where money goes, so staff can't change them, and a
  // new bank account is checked with Paystack here rather than trusting the form's word.
  const bankDetailsChanged = data.bankAccountNumber !== store.bankAccountNumber || data.bankCode !== store.bankCode;
  const paymentDetailsChanged = bankDetailsChanged || data.paystackPublicKey !== store.paystackPublicKey;
  if (paymentDetailsChanged) {
    const session = await auth();
    if (session?.user?.id !== store.userId) {
      return { error: "Only the store owner can change bank or Paystack details." };
    }
  }

  let bank = { bankName: store.bankName, bankAccountName: store.bankAccountName, bankAccountVerified: store.bankAccountVerified };
  if (bankDetailsChanged) {
    const resolved =
      data.bankAccountNumber && data.bankCode
        ? await resolveBankAccount(data.bankAccountNumber, data.bankCode).catch(() => null)
        : null;
    // An account Paystack can't confirm is still saved for customers to pay into by hand, but
    // stays unverified, so withdrawals and payout-branded transfer accounts won't use it.
    bank = {
      bankName: data.bankName ?? null,
      bankAccountName: resolved?.ok ? resolved.accountName : null,
      bankAccountVerified: !!resolved?.ok,
    };
  }

  // Font choice is a Basic+ feature (accent color stays available on every plan), silently
  // clamp rather than error, so a gated field doesn't block saving the rest of this form.
  const themeFont = hasFeature(store.subscription, "THEME_CUSTOMIZATION") ? data.themeFont : "sans";

  await prisma.store.update({
    where: { id: store.id },
    data: {
      name: data.name,
      niche: data.niche,
      phone: data.phone,
      whatsappNumber: data.whatsappNumber,
      email: data.email,
      address: data.address,
      description: data.description,
      logoUrl: data.logoUrl,
      bannerUrl: data.bannerUrl,
      theme: { color: data.themeColor || undefined, font: themeFont || undefined },
      socialLinks: {
        instagram: data.socialInstagram || undefined,
        facebook: data.socialFacebook || undefined,
        twitter: data.socialTwitter || undefined,
        tiktok: data.socialTiktok || undefined,
      },
      announcementText: data.announcementText,
      announcementEnabled: data.announcementEnabled,
      ...bank,
      bankCode: data.bankCode,
      bankAccountNumber: data.bankAccountNumber,
      // The Paystack subaccount (getOrCreateStoreSubaccount in orders.ts) and Transfer
      // Recipient (getOrCreateTransferRecipient in actions/ledger.ts) were made for the old
      // account, so drop both and let them be recreated for the new one.
      paystackSubaccountCode: bankDetailsChanged ? null : undefined,
      paystackTransferRecipientCode: bankDetailsChanged ? null : undefined,
      paystackPublicKey: data.paystackPublicKey,
      isPublished: data.isPublished,
    },
  });

  revalidatePath("/dashboard/settings");
  revalidatePath(`/shop/${store.slug}`, "layout");
  return { success: true };
}

type VerifyBankAccountResult = { ok: true; accountName: string } | { ok: false; error: string };

/** Called from the settings form's "Verify" button, confirms the account is real via Paystack before the seller can save it as verified. */
export async function verifyBankAccount(accountNumber: string, bankCode: string): Promise<VerifyBankAccountResult> {
  await getCurrentStore();
  if (!accountNumber.trim() || !bankCode.trim()) return { ok: false, error: "Select a bank and enter an account number." };
  return resolveBankAccount(accountNumber, bankCode);
}
