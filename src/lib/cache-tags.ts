/** Cache tags for public data. Admin actions call revalidateTag() with these. */
export const CACHE_TAGS = {
  products: "products",
  categories: "categories",
  settings: "settings",
} as const;

/** Safety-net revalidation window (seconds) for public pages. */
export const PUBLIC_REVALIDATE_SECONDS = 60;
