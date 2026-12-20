import "server-only";

import { requireAdmin } from "@/lib/auth";
import type { Category, ProductImage, ProductWithRelations } from "@/lib/types";

export const ADMIN_PAGE_SIZE = 50;

export const STATUS_FILTERS = [
  { value: "all", label: "All products" },
  { value: "published", label: "Published" },
  { value: "hidden", label: "Hidden" },
  { value: "featured", label: "Featured" },
] as const;

export type StatusFilter = (typeof STATUS_FILTERS)[number]["value"];

export function parseStatus(value: string | undefined): StatusFilter {
  return STATUS_FILTERS.some((s) => s.value === value) ? (value as StatusFilter) : "all";
}

const SELECT = "*, images:product_images(*), category:categories(id, name, slug)" as const;

function sortImages<T extends { images: ProductImage[]; price: number }>(row: T): T {
  return {
    ...row,
    price: Number(row.price),
    images: [...row.images].sort((a, b) => a.sort_order - b.sort_order),
  };
}

export async function listAdminProducts(params: {
  q: string;
  categoryId: string | null;
  uncategorised: boolean;
  status: StatusFilter;
  page: number;
}): Promise<{ items: ProductWithRelations[]; total: number; pageCount: number }> {
  const { supabase } = await requireAdmin();

  let query = supabase.from("products").select(SELECT, { count: "exact" });

  if (params.q) {
    const pattern = `"%${params.q}%"`;
    query = query.or(`name.ilike.${pattern},sku.ilike.${pattern}`);
  }
  if (params.uncategorised) query = query.is("category_id", null);
  else if (params.categoryId) query = query.eq("category_id", params.categoryId);
  if (params.status === "published") query = query.eq("is_published", true);
  if (params.status === "hidden") query = query.eq("is_published", false);
  if (params.status === "featured") query = query.eq("is_featured", true);

  const from = (params.page - 1) * ADMIN_PAGE_SIZE;
  const { data, error, count } = await query
    .order("updated_at", { ascending: false })
    .order("id")
    .range(from, from + ADMIN_PAGE_SIZE - 1);

  if (error && error.code !== "PGRST103") {
    throw new Error(`Could not load products: ${error.message}`);
  }

  const total = count ?? 0;
  return {
    items: (data ?? []).map(sortImages),
    total,
    pageCount: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
  };
}

/** Any product (published or hidden) by id, or null. */
export async function getAdminProduct(id: string): Promise<ProductWithRelations | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("products").select(SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load product: ${error.message}`);
  return data ? sortImages(data) : null;
}

export async function getAdminCategories(): Promise<Category[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order")
    .order("name");
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return data;
}

export type AdminCategory = Category & { productCount: number };

/** Categories with how many products (published or hidden) each has. */
export async function getAdminCategoriesWithCounts(): Promise<AdminCategory[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("categories")
    .select("*, products(count)")
    .order("sort_order")
    .order("name");
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return data.map(({ products, ...c }) => ({ ...c, productCount: products[0]?.count ?? 0 }));
}
