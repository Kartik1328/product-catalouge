import "server-only";

import { cache } from "react";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";

export type CategoryWithCount = Category & { productCount: number };

/** All categories in display order, with how many published products each has. */
export const getCategories = cache(async (): Promise<CategoryWithCount[]> => {
  if (!isSupabaseConfigured()) return [];

  // RLS limits the embedded count to published products.
  const { data, error } = await createPublicClient([CACHE_TAGS.categories, CACHE_TAGS.products])
    .from("categories")
    .select("*, products(count)")
    .order("sort_order")
    .order("name");

  if (error) throw new Error(`Could not load categories: ${error.message}`);

  return data.map(({ products, ...category }) => ({
    ...category,
    productCount: products[0]?.count ?? 0,
  }));
});
