import { slugify } from "@/lib/slugify";
import { cleanDescription } from "@/lib/product-description";

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const MAX_IMPORT_ROWS = 1000;

export type ImportedProduct = {
  slug: string;
  categoryName: string | null;
  data: {
    name: string;
    description: string | null;
    price: number;
    compareAtPrice: number | null;
    costPrice: number | null;
    sku: string | null;
    trackInventory: boolean;
    stockQuantity: number;
    isActive: boolean;
    isFeatured: boolean;
  };
};

function parseBool(value: string): boolean {
  return ["true", "1", "yes"].includes(value.trim().toLowerCase());
}

/** Blank means "not set"; anything else must be a non-negative number. */
function parseAmount(value: string | undefined): number | null | "invalid" {
  const text = value?.trim();
  if (!text) return null;
  const amount = Number(text);
  return Number.isFinite(amount) && amount >= 0 ? amount : "invalid";
}

/** Checks one CSV row (header row excluded) and turns it into product fields, or says why it can't be imported. */
export function parseProductRow(row: Record<string, string>): { ok: true; product: ImportedProduct } | { ok: false; error: string } {
  const name = row.name?.trim();
  if (!name) return { ok: false, error: "missing name" };
  if (name.length > 200) return { ok: false, error: "name is longer than 200 characters" };

  const price = parseAmount(row.price);
  if (price === null || price === "invalid") return { ok: false, error: "price must be a number of 0 or more" };
  const compareAtPrice = parseAmount(row.compareAtPrice);
  if (compareAtPrice === "invalid") return { ok: false, error: "compareAtPrice must be a number of 0 or more, or blank" };
  const costPrice = parseAmount(row.costPrice);
  if (costPrice === "invalid") return { ok: false, error: "costPrice must be a number of 0 or more, or blank" };

  const stockText = row.stockQuantity?.trim();
  const stockQuantity = stockText ? Number(stockText) : 0;
  if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
    return { ok: false, error: "stockQuantity must be a whole number of 0 or more, or blank" };
  }

  const slug = slugify(row.slug?.trim() || name);
  if (!slug) return { ok: false, error: "name or slug needs at least one letter or number" };

  return {
    ok: true,
    product: {
      slug,
      categoryName: row.category?.trim() || null,
      data: {
        name,
        description: cleanDescription(row.description),
        price,
        compareAtPrice,
        costPrice,
        sku: row.sku?.trim() || null,
        trackInventory: row.trackInventory ? parseBool(row.trackInventory) : true,
        stockQuantity,
        isActive: row.isActive ? parseBool(row.isActive) : true,
        isFeatured: row.isFeatured ? parseBool(row.isFeatured) : false,
      },
    },
  };
}
