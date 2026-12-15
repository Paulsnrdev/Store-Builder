import { z } from "zod";
import { NIGERIAN_STATES } from "@/lib/nigerian-states";

// Checkout is public, so everything a buyer sends is bounded here before it reaches the
// database, Paystack or an email.
const EMAIL_ERROR = "Enter a valid email address, or leave it blank.";
export const placeOrderSchema = z.object({
  storeId: z.string().min(1).max(50),
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(50),
        variantId: z.string().min(1).max(50).nullable(),
        quantity: z.number().int("Invalid quantity.").min(1, "Invalid quantity.").max(999, "Quantity is too large."),
      })
    )
    .min(1, "Cart is empty.")
    .max(50, "Your cart has too many different items. Split it into smaller orders."),
  customer: z.object({
    name: z.string().trim().min(1, "Name and phone are required.").max(100, "Name is too long."),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[\d\s()-]{7,20}$/, "Enter a valid phone number.")
      .refine((phone) => phone.replace(/\D/g, "").length >= 7, "Enter a valid phone number."),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, EMAIL_ERROR)
      .refine((email) => email === "" || z.email().safeParse(email).success, EMAIL_ERROR)
      .transform((email) => email || undefined)
      .optional(),
  }),
  shippingAddress: z.object({
    address: z.string().trim().min(1, "Shipping address is required.").max(300, "Address is too long."),
    state: z.string().refine((state) => (NIGERIAN_STATES as readonly string[]).includes(state), "Select your state."),
  }),
  paymentMethod: z.enum(["PAYSTACK", "BANK_TRANSFER", "CASH_ON_DELIVERY"]),
  discountCode: z.string().trim().max(50).optional(),
  customerNote: z.string().trim().max(1000, "Note is too long (1,000 characters max).").optional(),
});
