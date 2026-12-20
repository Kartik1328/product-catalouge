import type { Metadata } from "next";
import { CategoryManager } from "@/components/admin/categories/category-manager";
import { getAdminCategoriesWithCounts } from "@/lib/queries/admin";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const categories = await getAdminCategoriesWithCounts();
  // The key resets local order/state whenever the saved list changes.
  const key = categories.map((c) => `${c.id}:${c.name}:${c.productCount}`).join("|");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Categories</h1>
        <p className="text-ink-muted mt-1">Group your products so visitors can find them easily.</p>
      </div>
      <CategoryManager key={key} categories={categories} />
    </div>
  );
}
