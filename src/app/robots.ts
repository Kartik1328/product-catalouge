import type { MetadataRoute } from "next";
import { getSiteUrl, isDemoMode } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl();
  // A preview with sample data must not show up in Google.
  if (isDemoMode()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/admin/"] }],
    sitemap: `${site}/sitemap.xml`,
  };
}
