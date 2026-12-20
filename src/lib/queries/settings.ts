import "server-only";

import { cache } from "react";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicClient } from "@/lib/supabase/server";
import type { SiteSettings } from "@/lib/types";

/** Used before Supabase is set up, or if settings cannot be loaded. */
export const DEFAULT_SETTINGS: SiteSettings = {
  id: true,
  business_name: "Thakur Enterprises", // TODO(owner): confirm business name / add logo
  tagline: "Quality products at honest prices",
  welcome_message: "Welcome! Browse our full range of products and current prices.",
  about_text: null,
  logo_url: null,
  phone: null,
  email: null,
  address: null,
  map_embed_url: null,
  show_phone: true,
  show_email: true,
  show_address: true,
  show_map: true,
  seo_title: "Thakur Enterprises — Product Catalogue",
  seo_description: "Browse the Thakur Enterprises product catalogue with current prices.",
  share_image_url: null,
  updated_at: new Date(0).toISOString(),
};

/**
 * Site settings for public pages. Falls back to defaults on error rather than
 * failing the whole site (header/footer depend on it).
 */
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  if (!isSupabaseConfigured()) return DEFAULT_SETTINGS;

  const { data, error } = await createPublicClient([CACHE_TAGS.settings])
    .from("site_settings")
    .select("*")
    .maybeSingle();

  if (error) {
    console.error("Could not load site settings:", error.message);
    return DEFAULT_SETTINGS;
  }
  return data ?? DEFAULT_SETTINGS;
});
