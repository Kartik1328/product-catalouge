import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { EmptyState } from "@/components/public/empty-state";
import { LinkButton } from "@/components/public/link-button";
import { ProductGrid } from "@/components/public/product-grid";
import { catalogueHref } from "@/lib/catalogue";
import { getCategories } from "@/lib/queries/categories";
import { getFeaturedProducts } from "@/lib/queries/products";
import { getSiteSettings } from "@/lib/queries/settings";

export const revalidate = 60;

export default async function HomePage() {
  const [settings, featured, categories] = await Promise.all([
    getSiteSettings(),
    getFeaturedProducts(8),
    getCategories(),
  ]);

  return (
    <>
      {/* Hero */}
      <section className="from-navy to-navy-light relative overflow-hidden bg-gradient-to-br text-white">
        <div
          className="bg-teal/20 pointer-events-none absolute -top-24 -right-24 size-96 rounded-full blur-3xl"
          aria-hidden
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:py-28">
          {settings.tagline && (
            <p className="text-teal mb-4 text-sm font-semibold tracking-widest uppercase">
              {settings.tagline}
            </p>
          )}
          <h1 className="max-w-3xl text-4xl leading-tight font-bold text-white sm:text-5xl lg:text-6xl">
            {settings.business_name}
          </h1>
          {settings.welcome_message && (
            <p className="mt-5 max-w-2xl text-lg text-slate-200 sm:text-xl">
              {settings.welcome_message}
            </p>
          )}
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/products" variant="accent" className="min-h-13 px-7 text-lg">
              Browse Catalogue <ArrowRight className="size-5" aria-hidden />
            </LinkButton>
            <LinkButton href="/contact" variant="ghostLight" className="min-h-13 px-7 text-lg">
              Contact us
            </LinkButton>
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20" aria-labelledby="featured">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 id="featured" className="text-2xl font-bold sm:text-3xl">
              Featured products
            </h2>
            <p className="text-ink-muted mt-1">Handpicked from our catalogue</p>
          </div>
          <Link
            href="/products"
            className="text-teal-dark hidden min-h-11 items-center gap-1 font-semibold hover:underline sm:inline-flex"
          >
            View all <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        {featured.length > 0 ? (
          <ProductGrid products={featured} className="lg:grid-cols-4" priorityCount={1} />
        ) : (
          <EmptyState
            title="Our catalogue is being updated"
            message="Featured products will appear here soon. You can still browse everything we have."
          >
            <LinkButton href="/products">Browse Catalogue</LinkButton>
          </EmptyState>
        )}
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="bg-subtle" aria-labelledby="categories">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
            <h2 id="categories" className="mb-8 text-2xl font-bold sm:text-3xl">
              Shop by category
            </h2>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <li key={category.id}>
                  <Link
                    href={catalogueHref({ category: category.slug })}
                    className="group hover:border-teal focus-visible:ring-teal/50 flex min-h-24 items-center justify-between gap-4 rounded-xl border bg-white p-5 shadow-sm transition outline-none hover:shadow-md focus-visible:ring-3"
                  >
                    <span className="flex items-center gap-4">
                      <span className="bg-navy/5 text-navy flex size-12 items-center justify-center rounded-lg">
                        <Layers className="size-6" aria-hidden />
                      </span>
                      <span>
                        <span className="text-ink block text-lg font-semibold">
                          {category.name}
                        </span>
                        <span className="text-ink-muted text-sm">
                          {category.productCount}{" "}
                          {category.productCount === 1 ? "product" : "products"}
                        </span>
                      </span>
                    </span>
                    <ArrowRight
                      className="text-ink-muted group-hover:text-teal-dark size-5 transition group-hover:translate-x-1"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
