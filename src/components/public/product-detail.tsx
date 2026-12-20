import Link from "next/link";
import { ChevronRight, MessageCircleQuestion } from "lucide-react";
import { catalogueHref } from "@/lib/catalogue";
import { formatPrice } from "@/lib/format";
import type { ProductWithRelations } from "@/lib/types";
import { AvailabilityBadge } from "./availability-badge";
import { LinkButton } from "./link-button";
import { ProductGallery } from "./product-gallery";

/** The product page body. Used by the public page and the admin preview. */
export function ProductDetail({ product }: { product: ProductWithRelations }) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-ink-muted mb-6 text-sm">
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <Link href="/products" className="hover:text-navy inline-flex min-h-11 items-center">
              Catalogue
            </Link>
          </li>
          {product.category && (
            <>
              <ChevronRight className="size-4" aria-hidden />
              <li>
                <Link
                  href={catalogueHref({ category: product.category.slug })}
                  className="hover:text-navy inline-flex min-h-11 items-center"
                >
                  {product.category.name}
                </Link>
              </li>
            </>
          )}
          <ChevronRight className="size-4" aria-hidden />
          <li aria-current="page" className="text-ink line-clamp-1 font-medium">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <ProductGallery images={product.images} name={product.name} />

        <div>
          <h1 className="text-3xl leading-tight font-bold sm:text-4xl">{product.name}</h1>

          <p className="text-navy mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            {formatPrice(product.price)}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <AvailabilityBadge availability={product.availability} className="text-sm" />
          </div>

          {product.short_description && (
            <p className="text-ink mt-6 text-lg leading-relaxed">{product.short_description}</p>
          )}

          <dl className="bg-subtle mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-xl p-5 text-[0.95rem]">
            {product.category && (
              <>
                <dt className="text-ink-muted">Category</dt>
                <dd>
                  <Link
                    href={catalogueHref({ category: product.category.slug })}
                    className="text-teal-dark -my-3 inline-flex min-h-11 items-center font-medium hover:underline"
                  >
                    {product.category.name}
                  </Link>
                </dd>
              </>
            )}
            {product.sku && (
              <>
                <dt className="text-ink-muted">Product code</dt>
                <dd className="font-medium">{product.sku}</dd>
              </>
            )}
            <dt className="text-ink-muted">Price</dt>
            <dd className="font-medium">{formatPrice(product.price)}</dd>
          </dl>

          {product.description && (
            <section className="mt-8" aria-labelledby="details">
              <h2 id="details" className="mb-3 text-xl font-semibold">
                Details
              </h2>
              <div className="text-ink leading-relaxed whitespace-pre-line">
                {product.description}
              </div>
            </section>
          )}

          <div className="mt-10 flex flex-col items-start gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <MessageCircleQuestion className="text-teal-dark size-6 shrink-0" aria-hidden />
              <p className="font-medium">Have a question about this product?</p>
            </div>
            <LinkButton href="/contact" variant="outline">
              Contact us
            </LinkButton>
          </div>
        </div>
      </div>
    </>
  );
}
