import type { MetadataRoute } from "next";
import { catalogueHref } from "@/lib/catalogue";
import { getSiteUrl } from "@/lib/env";
import { getCategories } from "@/lib/queries/categories";
import { getPublishedProductSlugs } from "@/lib/queries/products";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteUrl();
  const [products, categories] = await Promise.all([getPublishedProductSlugs(), getCategories()]);

  const pages: MetadataRoute.Sitemap = [
    { url: `${site}/`, changeFrequency: "daily", priority: 1 },
    { url: `${site}/products`, changeFrequency: "daily", priority: 0.9 },
    { url: `${site}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${site}/contact`, changeFrequency: "monthly", priority: 0.5 },
  ];

  const categoryPages: MetadataRoute.Sitemap = categories
    .filter((c) => c.productCount > 0)
    .map((c) => ({
      url: `${site}${catalogueHref({ category: c.slug })}`,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  const productPages: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${site}/products/${p.slug}`,
    lastModified: p.updated_at,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...pages, ...categoryPages, ...productPages];
}
