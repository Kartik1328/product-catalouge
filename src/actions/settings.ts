"use server";

import { z } from "zod";
import { fail, PREVIEW_NOT_SAVED, type ActionResult } from "@/lib/action-result";
import { assertAdmin, NOT_ALLOWED } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";
import { revalidateSettings } from "@/lib/revalidate";
import { isOwnBucketFile, pathFromPublicUrl, PRODUCT_IMAGES_BUCKET } from "@/lib/storage";
import { settingsFormSchema, type SettingsFormInput } from "@/lib/validations/settings";

export async function updateSettings(input: SettingsFormInput): Promise<ActionResult> {
  const ctx = await assertAdmin();
  if (!ctx) return fail(NOT_ALLOWED);
  const { supabase } = ctx;

  const parsed = settingsFormSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Please fix the highlighted fields.", z.flattenError(parsed.error).fieldErrors);
  }
  const v = parsed.data;
  if (isDemoMode()) return fail(PREVIEW_NOT_SAVED);

  const { data: current, error: loadError } = await supabase
    .from("site_settings")
    .select("logo_url, share_image_url")
    .maybeSingle();
  if (loadError || !current) return fail("Sorry, we couldn't load your settings. Please reload.");

  // Images must be unchanged, removed, or a new upload in our bucket's site/ folder.
  for (const field of ["logo_url", "share_image_url"] as const) {
    const url = v[field];
    if (url && url !== current[field] && !isOwnBucketFile(url, pathFromPublicUrl(url), "site")) {
      return fail("One of the images could not be verified. Please upload it again.");
    }
  }

  const { error } = await supabase
    .from("site_settings")
    .update({
      business_name: v.business_name,
      tagline: v.tagline || null,
      welcome_message: v.welcome_message || null,
      about_text: v.about_text || null,
      logo_url: v.logo_url || null,
      phone: v.phone || null,
      email: v.email || null,
      address: v.address || null,
      map_embed_url: v.map_embed_url || null,
      show_phone: v.show_phone,
      show_email: v.show_email,
      show_address: v.show_address,
      show_map: v.show_map,
      seo_title: v.seo_title || null,
      seo_description: v.seo_description || null,
      share_image_url: v.share_image_url || null,
    })
    .eq("id", true);
  if (error) return fail("Sorry, we couldn't save your settings. Please try again.");

  // Delete replaced/removed image files from storage.
  const oldFiles = (["logo_url", "share_image_url"] as const)
    .filter((f) => current[f] && current[f] !== v[f])
    .map((f) => pathFromPublicUrl(current[f]))
    .filter((p): p is string => !!p && p.startsWith("site/"));
  if (oldFiles.length > 0) {
    const { error: rmError } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(oldFiles);
    if (rmError) console.error("Could not delete old site images:", rmError.message);
  }

  revalidateSettings();
  return { ok: true, message: "Settings saved" };
}
