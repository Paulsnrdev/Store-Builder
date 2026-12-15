import { z } from "zod";

const UPLOAD_HOST = "https://res.cloudinary.com/";

/**
 * Store images are shown with next/image, which only allows Cloudinary (next.config.ts), so
 * any other host makes the page that shows it fail to render, the shared marketplace included.
 * Images reach us through the upload action, which always returns a Cloudinary URL.
 */
export const uploadedImageUrl = z
  .string()
  .url()
  .refine((url) => url.startsWith(UPLOAD_HOST), "Upload the image instead of linking to it.");
