"use server";

import { cloudinary } from "@/lib/cloudinary";
import { getCurrentStore } from "@/lib/store";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export async function uploadImage(formData: FormData): Promise<{ url?: string; error?: string }> {
  const store = await getCurrentStore();

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { error: "No file provided." };
  }
  // No SVG: it can carry script, and it would be served from Cloudinary as an image anyone can open.
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { error: "Upload a JPG, PNG, WebP, GIF or AVIF image." };
  }
  if (file.size > 8 * 1024 * 1024) {
    return { error: "Image must be under 8MB." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;

  try {
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: `storehike/${store.id}`,
    });
    return { url: result.secure_url };
  } catch {
    return { error: "Upload failed. Check Cloudinary configuration." };
  }
}
