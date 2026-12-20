import "server-only";

import { cache } from "react";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { PAGE_SIZE, type SortKey } from "@/lib/catalogue";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/server";
import type { Category, Product, ProductImage, ProductWithRelations } from "@/lib/types";

const PRODUCT_SELECT = "*, images:product_images(*), category:categories(id, name, slug)" as const;

type ProductRow = Product & {
  images: ProductImage[];
  category: Pick<Category, "id" | "name" | "slug"> | null;
};

function toProduct(row: ProductRow): ProductWithRelations {
  return {
    ...row,
    price: Number(row.price),
    images: [...row.images].sort((a, b) => a.sort_order - b.sort_order),
  };
}

function db() {
  return createPublicClient([CACHE_TAGS.products]);
}

export type ProductListParams = {
  q: string;
  categoryId: string | null;
  sort: SortKey;
  page: number;
};

export type ProductListResult = {
  items: ProductWithRelations[];
  total: number;
  page: number;
  pageCount: number;
};

/** Published products for the catalogue: search, category filter, sort, paging. */
export async function listProducts({
  q,
  categoryId,
  sort,
  page,
}: ProductListParams): Promise<ProductListResult> {
  if (!isSupabaseConfigured()) return { items: [], total: 0, page: 1, pageCount: 1 };

  let query = db()
    .from("products")
    .select(PRODUCT_SELECT, { count: "exact" })
    .eq("is_published", true);

  if (categoryId) query = query.eq("category_id", categoryId);

  if (q) {
    // q is pre-cleaned (cleanSearch); quoting keeps PostgREST syntax safe.
    const pattern = `"%${q}%"`;
    query = query.or(
      [
        `name.ilike.${pattern}`,
        `sku.ilike.${pattern}`,
        `short_description.ilike.${pattern}`,
        `description.ilike.${pattern}`,
      ].join(","),
    );
  }

  switch (sort) {
    case "price_asc":
      query = query.order("price", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price", { ascending: false });
      break;
    case "name":
      query = query.order("name", { ascending: true });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }
  query = query.order("id");

  const from = (page - 1) * PAGE_SIZE;
  const { data, error, count } = await query.range(from, from + PAGE_SIZE - 1);

  // PGRST103 = asked for a page past the end: treat as an empty page.
  if (error && error.code !== "PGRST103") {
    throw new Error(`Could not load products: ${error.message}`);
  }

  const total = count ?? 0;
  return {
    items: (data ?? []).map(toProduct),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getFeaturedProducts(limit = 8): Promise<ProductWithRelations[]> {
  if (!isSupabaseConfigured()) return [];

  const { data, error } = await db()
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_published", true)
    .eq("is_featured", true)
    .order("updated_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Could not load featured products: ${error.message}`);
  return data.map(toProduct);
}

/** A published product by slug, or null (→ 404). Deduped per request. */
export const getProductBySlug = cache(
  async (slug: string): Promise<ProductWithRelations | null> => {
    if (!isSupabaseConfigured()) return null;

    const { data, error } = await db()
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("is_published", true)
      .eq("slug", slug)
      .maybeSingle();

    if (error) throw new Error(`Could not load product: ${error.message}`);
    return data ? toProduct(data) : null;
  },
);

/** Slugs + last-modified dates of all published products, for the sitemap. */
export async function getPublishedProductSlugs(): Promise<{ slug: string; updated_at: string }[]> {
  if (!isSupabaseConfigured()) return [];

  const { data, error } = await db()
    .from("products")
    .select("slug, updated_at")
    .eq("is_published", true)
    .order("updated_at", { ascending: false })
    .limit(5000);

  if (error) throw new Error(`Could not load product list: ${error.message}`);
  return data;
}
