"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireStoreOwner } from "@/lib/store";
import { createTransferRecipient, initiateTransfer } from "@/lib/paystack";
import { resolveWithdrawal } from "@/lib/ledger";
import type { Store } from "@/generated/prisma/client";

type WithdrawResult = { ok: true; reference: string; status: "COMPLETED" | "PENDING" } | { ok: false; error: string };

/** Lazily creates and caches a Paystack Transfer Recipient for a store's verified bank account. */
async function getOrCreateTransferRecipient(store: Store): Promise<{ ok: true; recipientCode: string } | { ok: false; error: string }> {
  if (store.paystackTransferRecipientCode) return { ok: true, recipientCode: store.paystackTransferRecipientCode };
  if (!store.bankAccountVerified || !store.bankCode || !store.bankAccountNumber) {
    return { ok: false, error: "Verify your bank account in Settings before withdrawing." };
  }

  const result = await createTransferRecipient({
    name: store.bankAccountName ?? store.name,
    accountNumber: store.bankAccountNumber,
    bankCode: store.bankCode,
  });
  if (!result.ok) return result;

  await prisma.store.update({ where: { id: store.id }, data: { paystackTransferRecipientCode: result.recipientCode } });
  return { ok: true, recipientCode: result.recipientCode };
}

/**
 * Sends a seller's requested amount to their verified bank account via Paystack Transfers.
 * The balance is reserved first, with a conditional decrement, so two requests at once can't
 * both pass the balance check and send money twice from the platform's pooled Paystack
 * balance. The reservation is a PENDING ledger entry that the transfer then settles: credited
 * back if Paystack refuses, otherwise left for the transfer webhook (see resolveWithdrawal).
 */
export async function requestWithdrawal(requested: number): Promise<WithdrawResult> {
  const store = await requireStoreOwner();

  const amount = Math.round(requested * 100) / 100;
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: "Enter an amount greater than zero." };
  }

  const recipient = await getOrCreateTransferRecipient(store);
  if (!recipient.ok) return recipient;

  const reference = `WD-${crypto.randomUUID()}`;
  const reserved = await prisma.$transaction(async (tx) => {
    const { count } = await tx.store.updateMany({
      where: { id: store.id, ledgerBalance: { gte: amount } },
      data: { ledgerBalance: { decrement: amount } },
    });
    if (count === 0) return false;
    await tx.ledgerEntry.create({
      data: { storeId: store.id, type: "DEBIT", reason: "WITHDRAWAL", status: "PENDING", amount, reference },
    });
    return true;
  });
  if (!reserved) return { ok: false, error: "Withdrawal amount exceeds your available balance." };

  let transfer;
  try {
    transfer = await initiateTransfer({
      amount,
      recipientCode: recipient.recipientCode,
      reason: `${store.name} withdrawal`,
      reference,
    });
  } catch (err) {
    // We can't tell whether Paystack created the transfer, so the reservation stays PENDING
    // for the webhook to settle rather than being credited back and possibly paid twice.
    console.error(`requestWithdrawal: no answer from Paystack for ${reference}`, err);
    revalidatePath("/dashboard/balance");
    return { ok: true, reference, status: "PENDING" };
  }

  if (!transfer.ok) {
    await resolveWithdrawal(reference, "failed");
    revalidatePath("/dashboard/balance");
    return { ok: false, error: transfer.error };
  }

  if (transfer.status === "success") await resolveWithdrawal(reference, "success");

  revalidatePath("/dashboard/balance");
  return { ok: true, reference, status: transfer.status === "success" ? "COMPLETED" : "PENDING" };
}

/**
 * Polled client-side by WithdrawForm right after a withdrawal so the UI can flip from
 * "Processing" to "Completed"/"Failed" the moment Paystack's transfer webhook resolves it,
 * instead of the seller having to manually reload the page to see the final state.
 */
export async function getWithdrawalStatus(reference: string): Promise<"PENDING" | "COMPLETED" | "FAILED" | null> {
  const store = await requireStoreOwner();
  const entry = await prisma.ledgerEntry.findUnique({ where: { reference } });
  if (!entry || entry.storeId !== store.id) return null;
  return entry.status as "PENDING" | "COMPLETED" | "FAILED";
}
