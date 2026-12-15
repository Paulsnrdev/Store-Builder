"use server";

import { prisma } from "@/lib/prisma";
import { validateDiscountCode, type DiscountValidation } from "@/lib/discounts";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export async function previewDiscount(storeId: string, code: string, subtotal: number): Promise<DiscountValidation> {
  // Stops working through guesses to find a store's codes.
  if (!(await checkRateLimit("discountCheck", await clientIp()))) {
    return { ok: false, error: "Too many attempts. Try again in a few minutes." };
  }
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) return { ok: false, error: "Store not found." };
  return validateDiscountCode(storeId, code, subtotal);
}
