import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, EyeOff, Pencil } from "lucide-react";
import { ProductDetail } from "@/components/public/product-detail";
import { SiteFooter } from "@/components/public/site-footer";
import { SiteHeader } from "@/components/public/site-header";
import { requireAdmin } from "@/lib/auth";
import { getAdminProduct } from "@/lib/queries/admin";
import { getSiteSettings } from "@/lib/queries/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

/** Admin-only: the product page exactly as visitors see it, even if hidden. */
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [product, settings] = await Promise.all([getAdminProduct(id), getSiteSettings()]);
  if (!product) notFound();

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <div className="border-b border-amber-200 bg-amber-50 text-amber-950">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <p className="flex items-center gap-2 font-medium">
            {product.is_published ? (
              <Eye className="size-5" aria-hidden />
            ) : (
              <EyeOff className="size-5" aria-hidden />
            )}
            Preview —{" "}
            {product.is_published
              ? "this product is published and visible to visitors."
              : "this product is hidden. Visitors can't see it yet."}
          </p>
          <Link
            href={`/admin/products/${product.id}`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-4 font-semibold"
          >
            <Pencil className="size-4" aria-hidden /> Edit product
          </Link>
        </div>
      </div>
      <SiteHeader businessName={settings.business_name} logoUrl={settings.logo_url} />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
          <ProductDetail product={product} />
        </div>
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
