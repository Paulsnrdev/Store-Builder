"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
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
  logoUrl: z.string().nullable().optional(),
  bannerUrl: z.string().nullable().optional(),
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
  bankAccountName: z.string().nullable().optional(),
  bankAccountVerified: z.coerce.boolean().default(false),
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
    bankAccountName: formData.get("bankAccountName") || null,
    bankAccountVerified: formData.get("bankAccountVerified") === "true",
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

  // Font choice is a Basic+ feature (accent color stays available on every plan), silently
  // clamp rather than error, so a gated field doesn't block saving the rest of this form.
  const themeFont = hasFeature(store.subscription, "THEME_CUSTOMIZATION") ? data.themeFont : "sans";

  // A previously-created Paystack subaccount (see getOrCreateStoreSubaccount in orders.ts) and
  // Transfer Recipient (see getOrCreateTransferRecipient in actions/ledger.ts) are both tied
  // to the bank details they were created with. If those changed, drop both so a withdrawal
  // can't send real money to a bank account the seller no longer controls.
  const bankDetailsChanged = data.bankAccountNumber !== store.bankAccountNumber || data.bankCode !== store.bankCode;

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
      bankName: data.bankName,
      bankCode: data.bankCode,
      bankAccountNumber: data.bankAccountNumber,
      bankAccountName: data.bankAccountName,
      bankAccountVerified: data.bankAccountVerified,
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
