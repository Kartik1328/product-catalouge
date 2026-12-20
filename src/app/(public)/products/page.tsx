import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryChips, CategorySidebar } from "@/components/public/catalogue/category-filter";
import { Pagination } from "@/components/public/catalogue/pagination";
import { SearchBox } from "@/components/public/catalogue/search-box";
import { SortSelect } from "@/components/public/catalogue/sort-select";
import { EmptyState } from "@/components/public/empty-state";
import { LinkButton } from "@/components/public/link-button";
import { ProductGrid } from "@/components/public/product-grid";
import { ProductGridSkeleton } from "@/components/public/skeletons";
import { cleanSearch, firstParam, parsePage, parseSort, type SortKey } from "@/lib/catalogue";
import { getCategories, type CategoryWithCount } from "@/lib/queries/categories";
import { listProducts } from "@/lib/queries/products";

export const revalidate = 60;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const params = await searchParams;
  const slug = firstParam(params.category);
  const category = slug ? (await getCategories()).find((c) => c.slug === slug) : undefined;
  const title = category ? `${category.name} — Catalogue` : "Catalogue";

  return {
    title,
    description: category
      ? `Browse ${category.name} products and current prices.`
      : "Browse all our products with current prices.",
    alternates: { canonical: category ? `/products?category=${category.slug}` : "/products" },
    // Search/sort/paged variants should not be indexed separately.
    robots: params.q || params.sort || params.page ? { index: false, follow: true } : undefined,
  };
}

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = cleanSearch(firstParam(params.q));
  const sort = parseSort(firstParam(params.sort));
  const page = parsePage(firstParam(params.page));
  const categorySlug = firstParam(params.category);

  const categories = await getCategories();
  const category = categorySlug ? categories.find((c) => c.slug === categorySlug) : undefined;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-6">
        <h1 className="text-3xl font-bold sm:text-4xl">{category ? category.name : "Catalogue"}</h1>
        <p className="text-ink-muted mt-2 text-lg">Browse our products and current prices.</p>
      </header>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <Suspense
          fallback={
            // Same shape as the search box + sort menu (stacked on phones), so nothing jumps.
            <>
              <div className="h-12 w-full rounded-xl border border-slate-300 bg-white shadow-sm" />
              <div className="h-12 w-full shrink-0 rounded-xl border border-slate-300 bg-white shadow-sm sm:w-56" />
            </>
          }
        >
          <SearchBox />
          <SortSelect />
        </Suspense>
      </div>

      <div className="mb-6">
        <CategoryChips categories={categories} active={categorySlug} q={q} sort={sort} />
      </div>

      <div className="grid gap-8 lg:grid-cols-[14rem_1fr]">
        <aside className="hidden lg:block">
          <div className="lg:sticky lg:top-28">
            <CategorySidebar categories={categories} active={categorySlug} q={q} sort={sort} />
          </div>
        </aside>

        <section aria-labelledby="results-heading" aria-live="polite">
          <h2 id="results-heading" className="sr-only">
            Products
          </h2>
          {/* A new key per query shows the skeleton while results load. */}
          <Suspense
            key={`${q}|${categorySlug ?? ""}|${sort}|${page}`}
            fallback={
              <>
                {/* Same height as the "N products" line, so nothing jumps when results arrive. */}
                <div className="mb-4 h-5" aria-hidden />
                <ProductGridSkeleton />
              </>
            }
          >
            <Results
              q={q}
              sort={sort}
              page={page}
              categorySlug={categorySlug}
              category={category}
            />
          </Suspense>
        </section>
      </div>
    </div>
  );
}

async function Results({
  q,
  sort,
  page,
  categorySlug,
  category,
}: {
  q: string;
  sort: SortKey;
  page: number;
  categorySlug: string | undefined;
  category: CategoryWithCount | undefined;
}) {
  if (categorySlug && !category) {
    return (
      <EmptyState
        title="Category not found"
        message="This category may have been renamed or removed."
      >
        <LinkButton href="/products">See all products</LinkButton>
      </EmptyState>
    );
  }

  const result = await listProducts({ q, sort, page, categoryId: category?.id ?? null });

  if (result.items.length === 0) {
    return (
      <EmptyState
        title="No products found. Try a different search."
        message={q ? `Nothing matched “${q}”.` : undefined}
      >
        {(q || category) && (
          <LinkButton href="/products" variant="outline">
            Clear search and filters
          </LinkButton>
        )}
      </EmptyState>
    );
  }

  return (
    <>
      <p className="text-ink-muted mb-4 text-sm">
        {result.total} {result.total === 1 ? "product" : "products"}
        {q && (
          <>
            {" "}
            for <span className="text-ink font-medium">“{q}”</span>
          </>
        )}
      </p>
      <ProductGrid products={result.items} priorityCount={3} />
      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        params={{ q, sort, category: categorySlug }}
      />
    </>
  );
}
