import type { Enums, Tables } from "@/lib/supabase/database.types";

export type Category = Tables<"categories">;
export type Product = Tables<"products">;
export type ProductImage = Tables<"product_images">;
export type SiteSettings = Tables<"site_settings">;
export type Availability = Enums<"product_availability">;

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  in_stock: "In stock",
  out_of_stock: "Out of stock",
  not_specified: "Not specified",
};

/** A product with its images (sorted, main first) and category, as shown on the site. */
export type ProductWithRelations = Product & {
  images: ProductImage[];
  category: Pick<Category, "id" | "name" | "slug"> | null;
};
