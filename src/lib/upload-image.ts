"use client";

import { createClient } from "@/lib/supabase/client";
import { isDemoMode } from "@/lib/env";
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES, PRODUCT_IMAGES_BUCKET } from "@/lib/storage";

export type UploadedImage = { url: string; storage_path: string };

/** An error with a message that can be shown to the owner as-is. */
export class UploadError extends Error {}

/** Checks a picked file before any work is done. Returns a message, or null if OK. */
export function checkImageFile(file: File): string | null {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return `“${file.name}” is not a JPG, PNG or WebP photo.`;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return `“${file.name}” is larger than 5 MB. Please choose a smaller photo.`;
  }
  return null;
}

async function compress(file: File): Promise<File> {
  const { default: imageCompression } = await import("browser-image-compression");
  const options = {
    maxWidthOrHeight: 1600,
    maxSizeMB: 0.3,
    useWebWorker: true,
    initialQuality: 0.82,
  };
  const webp = await imageCompression(file, { ...options, fileType: "image/webp" });
  if (webp.type === "image/webp") return webp;
  // Some browsers (older Safari) cannot encode WebP: fall back to JPEG.
  return imageCompression(file, { ...options, fileType: "image/jpeg" });
}

/**
 * Compresses (max 1600px, ~300 KB) and uploads a photo to Supabase Storage as
 * the logged-in admin. Storage policies reject non-admins.
 */
export async function compressAndUpload(
  file: File,
  folder: "products" | "site",
): Promise<UploadedImage> {
  const problem = checkImageFile(file);
  if (problem) throw new UploadError(problem);

  let compressed: File;
  try {
    compressed = await compress(file);
  } catch {
    throw new UploadError(`“${file.name}” could not be read. Is it a valid photo?`);
  }

  const ext = compressed.type === "image/webp" ? "webp" : "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;

  // Preview mode has no storage: show the shrunk photo from this device instead.
  if (isDemoMode()) return { url: URL.createObjectURL(compressed), storage_path: path };
  const supabase = createClient();
  const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).upload(path, compressed, {
    contentType: compressed.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) {
    throw new UploadError(
      `“${file.name}” could not be uploaded. Please check your internet connection and try again.`,
    );
  }

  const { data } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl, storage_path: path };
}
