import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ProductForm } from "@/components/admin/products/product-form";
import { getAdminCategories } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  const categories = await getAdminCategories();
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="text-ink-muted hover:text-navy inline-flex min-h-11 items-center gap-1"
        >
          <ChevronLeft className="size-4" aria-hidden /> All products
        </Link>
        <h1 className="text-2xl font-bold sm:text-3xl">Add product</h1>
        <p className="text-ink-muted mt-1">Fields marked * are required.</p>
      </div>
      <ProductForm product={null} categories={categories} />
    </div>
  );
}
