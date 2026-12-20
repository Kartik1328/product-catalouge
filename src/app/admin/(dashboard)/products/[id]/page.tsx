import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ProductForm } from "@/components/admin/products/product-form";
import { getAdminCategories, getAdminProduct } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, categories] = await Promise.all([getAdminProduct(id), getAdminCategories()]);
  if (!product) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="text-ink-muted hover:text-navy inline-flex min-h-11 items-center gap-1"
        >
          <ChevronLeft className="size-4" aria-hidden /> All products
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold sm:text-3xl">Edit product</h1>
          <span
            className={
              product.is_published
                ? "bg-teal/15 text-teal-dark rounded-full px-3 py-1 text-sm font-semibold"
                : "rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-600"
            }
          >
            {product.is_published ? "Published" : "Hidden"}
          </span>
        </div>
        <p className="text-ink-muted mt-1">Fields marked * are required.</p>
      </div>
      <ProductForm key={product.updated_at} product={product} categories={categories} />
    </div>
  );
}
