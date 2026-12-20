import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";

/**
 * Makes product changes visible on the public site immediately.
 * Pass every slug the product had before and after the change.
 */
export function revalidateProducts(slugs: (string | null | undefined)[] = []): void {
  revalidateTag(CACHE_TAGS.products);
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/sitemap.xml");
  for (const slug of new Set(slugs.filter(Boolean))) {
    revalidatePath(`/products/${slug}`);
  }
  revalidatePath("/admin", "layout");
}

export function revalidateCategories(): void {
  revalidateTag(CACHE_TAGS.categories);
  revalidateTag(CACHE_TAGS.products);
  revalidatePath("/", "layout");
}

export function revalidateSettings(): void {
  revalidateTag(CACHE_TAGS.settings);
  revalidatePath("/", "layout");
}
