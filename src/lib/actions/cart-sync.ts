"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { CartItem } from "@/components/storefront/cart-context";
import { hasFeature } from "@/lib/plan-features";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { uploadedImageUrl } from "@/lib/image-url";

export type SyncedCart = { items: CartItem[]; updatedAt: string } | null;

// A saved cart is read back on any device that enters the same phone number, so what goes in
// is checked: the cart page renders these fields (images through next/image, which only allows
// uploaded ones). Checkout re-prices everything, so prices here are display only.
const cartItemsSchema = z
  .array(
    z.object({
      productId: z.string().min(1).max(50),
      variantId: z.string().min(1).max(50).nullable(),
      name: z.string().max(200),
      variantName: z.string().max(200).nullable(),
      price: z.number().nonnegative(),
      image: uploadedImageUrl.nullable(),
      quantity: z.number().int().min(1).max(999),
      slug: z.string().max(200),
      maxQuantity: z.number().int().nonnegative(),
    })
  )
  .max(50);

function cleanPhone(phone: string): string | null {
  const trimmed = phone.trim();
  return trimmed && trimmed.length <= 20 ? trimmed : null;
}

async function storeHasCartSync(storeId: string): Promise<boolean> {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    include: { subscription: { include: { plan: true } } },
  });
  return !!store && hasFeature(store.subscription, "CART_SYNC");
}

export async function pullCart(storeId: string, phone: string): Promise<SyncedCart> {
  const phoneTrimmed = cleanPhone(phone);
  if (!phoneTrimmed) return null;
  // Tight, because anyone who knows a store and a phone number can read that cart.
  if (!(await checkRateLimit("cartPull", await clientIp()))) return null;
  if (!(await storeHasCartSync(storeId))) return null;

  const cart = await prisma.cart.findUnique({ where: { storeId_phone: { storeId, phone: phoneTrimmed } } });
  if (!cart) return null;

  return { items: cart.items as unknown as CartItem[], updatedAt: cart.updatedAt.toISOString() };
}

export async function pushCart(storeId: string, phone: string, items: CartItem[]): Promise<{ updatedAt: string } | null> {
  const phoneTrimmed = cleanPhone(phone);
  const parsed = cartItemsSchema.safeParse(items);
  if (!phoneTrimmed || !parsed.success) return null;
  if (!(await checkRateLimit("cartPush", await clientIp()))) return null;
  if (!(await storeHasCartSync(storeId))) return null;

  const cart = await prisma.cart.upsert({
    where: { storeId_phone: { storeId, phone: phoneTrimmed } },
    update: { items: parsed.data },
    create: { storeId, phone: phoneTrimmed, items: parsed.data },
  });

  return { updatedAt: cart.updatedAt.toISOString() };
}
