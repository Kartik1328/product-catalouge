import "server-only";

import type { AdminContext } from "@/lib/auth";
import { AVAILABILITY_LABELS, type Availability } from "@/lib/types";

export type ExportRow = {
  id: string;
  name: string;
  slug: string;
  price: number;
  sku: string | null;
  category: string | null;
  availability: Availability;
  is_published: boolean;
  is_featured: boolean;
  short_description: string | null;
  description: string | null;
  image_urls: string[];
  created_at: string;
  updated_at: string;
};

const BATCH = 1000;

/** Every product (published and hidden), with category name and image URLs. */
export async function loadExportRows(supabase: AdminContext["supabase"]): Promise<ExportRow[]> {
  const rows: ExportRow[] = [];
  for (let from = 0; ; from += BATCH) {
    const { data, error } = await supabase
      .from("products")
      .select("*, images:product_images(url, sort_order), category:categories(name)")
      .order("created_at")
      .order("id")
      .range(from, from + BATCH - 1);
    if (error) throw new Error(`Export failed: ${error.message}`);

    for (const p of data) {
      rows.push({
        id: p.id,
        name: p.name,
        slug: p.slug,
        price: Number(p.price),
        sku: p.sku,
        category: p.category?.name ?? null,
        availability: p.availability,
        is_published: p.is_published,
        is_featured: p.is_featured,
        short_description: p.short_description,
        description: p.description,
        image_urls: [...p.images].sort((a, b) => a.sort_order - b.sort_order).map((i) => i.url),
        created_at: p.created_at,
        updated_at: p.updated_at,
      });
    }
    if (data.length < BATCH) break;
  }
  return rows;
}

/**
 * One CSV cell. Quotes when needed, and neutralises text that a spreadsheet
 * would run as a formula (CSV injection).
 */
function cell(value: string | number | boolean | null): string {
  if (value === null) return "";
  let s = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: ExportRow[]): string {
  const header = [
    "Name",
    "Price (INR)",
    "Product code (SKU)",
    "Category",
    "Availability",
    "Published",
    "Featured",
    "Short description",
    "Full description",
    "Main image URL",
    "All image URLs",
    "Web address (slug)",
    "Created",
    "Last updated",
    "ID",
  ];
  const lines = rows.map((r) =>
    [
      r.name,
      r.price.toFixed(2),
      r.sku,
      r.category,
      AVAILABILITY_LABELS[r.availability],
      r.is_published ? "Yes" : "No",
      r.is_featured ? "Yes" : "No",
      r.short_description,
      r.description,
      r.image_urls[0] ?? null,
      r.image_urls.join(" | "),
      r.slug,
      r.created_at,
      r.updated_at,
      r.id,
    ]
      .map(cell)
      .join(","),
  );
  // BOM so Excel opens ₹ and Hindi text correctly.
  return `\uFEFF${[header.map(cell).join(","), ...lines].join("\r\n")}\r\n`;
}

export function exportFilename(ext: "csv" | "json"): string {
  const date = new Date().toISOString().slice(0, 10);
  return `thakur-enterprises-products-${date}.${ext}`;
}
