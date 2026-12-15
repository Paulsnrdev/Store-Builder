"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { getCurrentStore } from "@/lib/store";
import { parseCsv } from "@/lib/csv";
import { slugify } from "@/lib/slugify";
import { getProductLimit } from "@/lib/plan-limits";
import { MAX_IMPORT_BYTES, MAX_IMPORT_ROWS, parseProductRow } from "@/lib/product-import";

export type ImportResult = { created: number; updated: number; errors: string[] };

/** Matches by name or slug, since "T-Shirts" and "T Shirts" share a slug and the slug must be unique per store. */
async function findOrCreateCategory(storeId: string, name: string): Promise<string> {
  const slug = slugify(name) || "category";
  const existing = await prisma.category.findFirst({
    where: { storeId, OR: [{ name: { equals: name, mode: "insensitive" } }, { slug }] },
  });
  if (existing) return existing.id;
  const created = await prisma.category.create({ data: { storeId, name, slug } });
  return created.id;
}

function saveError(err: unknown): string {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    const target = String(err.meta?.target ?? "");
    if (target.includes("sku")) return "another product already uses this SKU";
  }
  console.error("importProductsCsv: row failed to save", err);
  return "couldn't be saved";
}

export async function importProductsCsv(_prev: ImportResult | null, formData: FormData): Promise<ImportResult> {
  const store = await getCurrentStore();
  const file = formData.get("file");
  const result: ImportResult = { created: 0, updated: 0, errors: [] };

  if (!(file instanceof File)) {
    result.errors.push("No file provided.");
    return result;
  }
  if (file.size > MAX_IMPORT_BYTES) {
    result.errors.push("That file is larger than 2 MB. Split it into smaller files.");
    return result;
  }

  const rows = parseCsv(await file.text());
  if (rows.length > MAX_IMPORT_ROWS) {
    result.errors.push(`That file has ${rows.length} products. Import at most ${MAX_IMPORT_ROWS} at a time.`);
    return result;
  }

  // Same limit createProduct enforces. Updates to existing products don't count against it.
  const limit = getProductLimit(store.subscription);
  let productCount = limit === null ? 0 : await prisma.product.count({ where: { storeId: store.id } });
  let skippedForLimit = 0;

  const categoryIds = new Map<string, string>();

  for (const [index, row] of rows.entries()) {
    const rowNum = index + 2; // account for header row, 1-indexed
    const parsed = parseProductRow(row);
    if (!parsed.ok) {
      result.errors.push(`Row ${rowNum}: ${parsed.error}, skipped.`);
      continue;
    }
    const { slug, categoryName, data } = parsed.product;

    try {
      const existingProduct = await prisma.product.findFirst({ where: { storeId: store.id, slug }, select: { id: true } });
      if (!existingProduct && limit !== null && productCount >= limit) {
        skippedForLimit += 1;
        continue;
      }

      let categoryId: string | null = null;
      if (categoryName) {
        const key = categoryName.toLowerCase();
        categoryId = categoryIds.get(key) ?? (await findOrCreateCategory(store.id, categoryName));
        categoryIds.set(key, categoryId);
      }

      if (existingProduct) {
        await prisma.product.update({ where: { id: existingProduct.id }, data: { ...data, categoryId } });
        result.updated += 1;
      } else {
        await prisma.product.create({ data: { ...data, categoryId, storeId: store.id, slug } });
        result.created += 1;
        productCount += 1;
      }
    } catch (err) {
      result.errors.push(`Row ${rowNum}: ${saveError(err)}, skipped.`);
    }
  }

  if (skippedForLimit > 0) {
    result.errors.push(
      `${skippedForLimit} new ${skippedForLimit === 1 ? "product was" : "products were"} skipped: your plan allows ${limit} products. Upgrade your plan to add more.`
    );
  }

  revalidatePath("/dashboard/products");
  return result;
}
