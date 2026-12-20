import { getSupabaseUrl } from "@/lib/env";

export const PRODUCT_IMAGES_BUCKET = "product-images";
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // before compression

/** Public URL prefix of files in our bucket. */
export function bucketPublicPrefix(): string {
  return `${getSupabaseUrl()}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`;
}

/** True if (url, path) is a genuine file in our bucket under the given folder. */
export function isOwnBucketFile(url: string, path: string | null, folder: "products" | "site") {
  if (!path || !/^[a-z]+\/[a-zA-Z0-9-]+\.(webp|jpe?g|png)$/.test(path)) return false;
  return path.startsWith(`${folder}/`) && url === `${bucketPublicPrefix()}${path}`;
}

/** Storage path of a file in our bucket, from its public URL (or null). */
export function pathFromPublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const prefix = bucketPublicPrefix();
  return url.startsWith(prefix) ? url.slice(prefix.length) : null;
}
