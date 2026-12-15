import { describe, expect, it } from "vitest";
import { parseProductRow } from "@/lib/product-import";

const row = { name: "Linen Shirt", price: "12500", category: "Shirts", stockQuantity: "4" };

function errorFor(overrides: Record<string, string>): string | undefined {
  const result = parseProductRow({ ...row, ...overrides });
  return result.ok ? undefined : result.error;
}

describe("parseProductRow", () => {
  it("turns a valid row into product fields with defaults", () => {
    const result = parseProductRow(row);
    expect(result).toEqual({
      ok: true,
      product: {
        slug: "linen-shirt",
        categoryName: "Shirts",
        data: {
          name: "Linen Shirt",
          description: null,
          price: 12500,
          compareAtPrice: null,
          costPrice: null,
          sku: null,
          trackInventory: true,
          stockQuantity: 4,
          isActive: true,
          isFeatured: false,
        },
      },
    });
  });

  it("requires a name and a price of 0 or more", () => {
    expect(errorFor({ name: " " })).toBe("missing name");
    expect(errorFor({ price: "" })).toMatch(/price/);
    expect(errorFor({ price: "-1" })).toMatch(/price/);
    expect(errorFor({ price: "free" })).toMatch(/price/);
    expect(errorFor({ price: "0" })).toBeUndefined();
  });

  it("rejects bad optional amounts instead of saving NaN", () => {
    expect(errorFor({ compareAtPrice: "abc" })).toMatch(/compareAtPrice/);
    expect(errorFor({ costPrice: "-5" })).toMatch(/costPrice/);
    expect(errorFor({ stockQuantity: "-3" })).toMatch(/stockQuantity/);
    expect(errorFor({ stockQuantity: "2.5" })).toMatch(/stockQuantity/);
  });

  it("makes a URL-safe slug from the slug column or the name", () => {
    const fromSlug = parseProductRow({ ...row, slug: "My Shirt!" });
    expect(fromSlug.ok && fromSlug.product.slug).toBe("my-shirt");
    expect(errorFor({ name: "!!!" })).toMatch(/slug/);
  });

  it("cleans the description", () => {
    const result = parseProductRow({ ...row, description: "<b>Soft</b><script>x()</script>" });
    expect(result.ok && result.product.data.description).toBe("<b>Soft</b>");
  });
});
