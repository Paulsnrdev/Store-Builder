import { describe, expect, it } from "vitest";
import { orderContact } from "@/lib/order-contact";
import { uploadedImageUrl } from "@/lib/image-url";

const customer = { name: "Later Name", email: "later@example.com", phone: "08031234567" };

describe("orderContact", () => {
  it("uses the details given at checkout, even if the customer row changed since", () => {
    expect(orderContact({ customerName: "Chidi", customerEmail: "chidi@example.com", customer })).toEqual({
      name: "Chidi",
      email: "chidi@example.com",
      phone: "08031234567",
    });
  });

  it("doesn't borrow another order's email when none was given at checkout", () => {
    expect(orderContact({ customerName: "Chidi", customerEmail: null, customer }).email).toBeNull();
  });

  it("falls back to the customer row for orders from before contacts were saved", () => {
    expect(orderContact({ customerName: null, customerEmail: null, customer })).toEqual(customer);
  });
});

describe("uploadedImageUrl", () => {
  it("accepts uploaded images only", () => {
    expect(uploadedImageUrl.safeParse("https://res.cloudinary.com/demo/image/upload/a.jpg").success).toBe(true);
    expect(uploadedImageUrl.safeParse("https://evil.example.com/a.jpg").success).toBe(false);
    expect(uploadedImageUrl.safeParse("http://res.cloudinary.com/demo/a.jpg").success).toBe(false);
    expect(uploadedImageUrl.safeParse("javascript:alert(1)").success).toBe(false);
  });
});
