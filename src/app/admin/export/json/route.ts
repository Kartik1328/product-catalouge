import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/auth";
import { exportFilename, loadExportRows } from "@/lib/export";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getAdminContext();
  if (!ctx) return NextResponse.json({ error: "Not allowed" }, { status: 401 });

  const [products, categories, settings] = await Promise.all([
    loadExportRows(ctx.supabase),
    ctx.supabase.from("categories").select("id, name, slug, sort_order").order("sort_order"),
    ctx.supabase.from("site_settings").select("*").maybeSingle(),
  ]);

  const body = JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      product_count: products.length,
      products,
      categories: categories.data ?? [],
      site_settings: settings.data ?? null,
    },
    null,
    2,
  );

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exportFilename("json")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
