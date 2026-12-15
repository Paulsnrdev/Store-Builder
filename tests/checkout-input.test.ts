import { describe, expect, it } from "vitest";
import { placeOrderSchema } from "@/lib/checkout-input";

const order = {
  storeId: "store_1",
  items: [{ productId: "prod_1", variantId: null, quantity: 2 }],
  customer: { name: " Chidi Okafor ", phone: "0803 123 4567", email: " Chidi@Example.com " },
  shippingAddress: { address: "12 Allen Avenue, Ikeja", state: "Lagos" },
  paymentMethod: "BANK_TRANSFER" as const,
};

function errorFor(input: unknown): string | undefined {
  const result = placeOrderSchema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.message;
}

describe("placeOrderSchema", () => {
  it("accepts a normal order and tidies the customer details", () => {
    const result = placeOrderSchema.parse(order);
    expect(result.customer.name).toBe("Chidi Okafor");
    expect(result.customer.email).toBe("chidi@example.com");
  });

  it("treats a blank email as no email", () => {
    expect(placeOrderSchema.parse({ ...order, customer: { ...order.customer, email: "  " } }).customer.email).toBeUndefined();
  });

  it("rejects an invalid email", () => {
    expect(errorFor({ ...order, customer: { ...order.customer, email: "not-an-email" } })).toBe(
      "Enter a valid email address, or leave it blank."
    );
  });

  it("rejects phone numbers that aren't numbers", () => {
    expect(errorFor({ ...order, customer: { ...order.customer, phone: "call me" } })).toBe("Enter a valid phone number.");
    expect(errorFor({ ...order, customer: { ...order.customer, phone: "-- -- --" } })).toBe("Enter a valid phone number.");
  });

  it("rejects fractional, zero and huge quantities", () => {
    for (const quantity of [1.5, 0, 1000, Number.NaN]) {
      expect(errorFor({ ...order, items: [{ ...order.items[0], quantity }] })).toBeDefined();
    }
  });

  it("rejects a state outside the list", () => {
    expect(errorFor({ ...order, shippingAddress: { ...order.shippingAddress, state: "Atlantis" } })).toBe("Select your state.");
  });

  it("caps the number of cart lines and the note length", () => {
    const items = Array.from({ length: 51 }, (_, i) => ({ productId: `p${i}`, variantId: null, quantity: 1 }));
    expect(errorFor({ ...order, items })).toMatch(/too many different items/);
    expect(errorFor({ ...order, customerNote: "x".repeat(1001) })).toMatch(/Note is too long/);
  });
});
