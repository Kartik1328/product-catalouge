import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/public/product-detail";
import { getSiteUrl } from "@/lib/env";
import { formatPrice } from "@/lib/format";
import { getProductBySlug } from "@/lib/queries/products";
import { getSiteSettings } from "@/lib/queries/settings";
import type { ProductWithRelations } from "@/lib/types";

export const revalidate = 60;

type Params = Promise<{ slug: string }>;

/** Pages are built on first visit, then cached (ISR). */
export function generateStaticParams(): { slug: string }[] {
  return [];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found", robots: { index: false } };

  const description =
    product.short_description ??
    `${product.name} — ${formatPrice(product.price)}. View details and photos.`;
  const image = product.images[0]?.url;

  return {
    title: product.name,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      type: "website",
      title: `${product.name} — ${formatPrice(product.price)}`,
      description,
      url: `/products/${product.slug}`,
      images: image ? [{ url: image, alt: product.name }] : undefined,
    },
  };
}

function ProductJsonLd({ product, brand }: { product: ProductWithRelations; brand: string }) {
  const site = getSiteUrl();
  const absolute = (url: string) => (url.startsWith("http") ? url : `${site}${url}`);
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.short_description ?? product.description ?? undefined,
    sku: product.sku ?? undefined,
    category: product.category?.name,
    image: product.images.map((i) => absolute(i.url)),
    brand: { "@type": "Brand", name: brand },
    offers: {
      "@type": "Offer",
      price: product.price.toFixed(2),
      priceCurrency: "INR",
      url: `${site}/products/${product.slug}`,
      availability:
        product.availability === "in_stock"
          ? "https://schema.org/InStock"
          : product.availability === "out_of_stock"
            ? "https://schema.org/OutOfStock"
            : undefined,
    },
  };

  return (
    <script
      type="application/ld+json"
      // Escape "<" so product text can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export default async function ProductPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProductBySlug(slug), getSiteSettings()]);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <ProductJsonLd product={product} brand={settings.business_name} />

      <ProductDetail product={product} />
    </div>
  );
}
