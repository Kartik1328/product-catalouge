"use server";

import { z } from "zod";
import { fail, PREVIEW_NOT_SAVED, type ActionResult } from "@/lib/action-result";
import { assertAdmin, NOT_ALLOWED, type AdminContext } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";
import { revalidateProducts } from "@/lib/revalidate";
import { isOwnBucketFile, pathFromPublicUrl, PRODUCT_IMAGES_BUCKET } from "@/lib/storage";
import {
  priceUpdateSchema,
  productFormSchema,
  type ProductFormInput,
} from "@/lib/validations/product";

type PgError = { code?: string; message: string };

function friendlyDbError(error: PgError): string {
  switch (error.code) {
    case "23505":
      return "Another product already uses this product code (SKU). Please use a different one.";
    case "42501":
      return NOT_ALLOWED;
    case "P0002":
      return "This product no longer exists. It may have been deleted.";
    case "23503":
      return "The chosen category no longer exists. Please pick another.";
    case "23514":
      return error.message.includes("photo")
        ? "Please add at least one photo."
        : "Some details are not valid. Please check the form.";
    default:
      return "Sorry, we couldn't save. Please check your internet connection and try again.";
  }
}

const idSchema = z.uuid();
const saveResultSchema = z.object({
  id: z.string(),
  slug: z.string(),
  old_slug: z.string().nullable(),
  removed_paths: z.array(z.string()),
});

async function removeFiles(supabase: AdminContext["supabase"], paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove(paths);
  if (error) console.error("Could not delete image files:", paths, error.message);
}

/** Create (id = null) or update a product with its photos. */
export async function saveProduct(
  input: ProductFormInput,
  id: string | null,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const ctx = await assertAdmin();
  if (!ctx) return fail(NOT_ALLOWED);
  const { supabase } = ctx;

  if (id !== null && !idSchema.safeParse(id).success) return fail("This product was not found.");

  const parsed = productFormSchema.safeParse(input);
  if (!parsed.success) {
    return fail("Please fix the highlighted fields.", z.flattenError(parsed.error).fieldErrors);
  }
  const values = parsed.data;
  if (isDemoMode()) return fail(PREVIEW_NOT_SAVED);

  // Photos must be files already on this product, or new uploads in our bucket.
  let existing: { url: string; storage_path: string | null }[] = [];
  if (id) {
    const { data, error } = await supabase
      .from("product_images")
      .select("url, storage_path")
      .eq("product_id", id);
    if (error) return fail(friendlyDbError(error));
    existing = data;
  }
  const images: { url: string; storage_path: string | null }[] = [];
  for (const img of values.images) {
    const known = existing.find((e) => e.url === img.url);
    if (known) images.push(known);
    else if (isOwnBucketFile(img.url, img.storage_path, "products")) images.push(img);
    else return fail("One of the photos could not be verified. Please remove it and upload again.");
  }

  const { data, error } = await supabase.rpc("admin_save_product", {
    p_id: id,
    p_product: {
      name: values.name,
      price: values.price,
      short_description: values.short_description || null,
      description: values.description || null,
      category_id: values.category_id || null,
      sku: values.sku || null,
      availability: values.availability,
      is_published: values.is_published,
      is_featured: values.is_featured,
    },
    p_images: images,
  });
  if (error) return fail(friendlyDbError(error));

  const result = saveResultSchema.safeParse(data);
  if (!result.success) return fail("Saved, but the page could not refresh. Please reload.");

  await removeFiles(supabase, result.data.removed_paths);
  revalidateProducts([result.data.slug, result.data.old_slug]);

  return {
    ok: true,
    message: id ? "Product saved" : "Product added",
    data: { id: result.data.id, slug: result.data.slug },
  };
}

export async function updatePrice(id: string, price: string): Promise<ActionResult> {
  const ctx = await assertAdmin();
  if (!ctx) return fail(NOT_ALLOWED);

  const parsed = priceUpdateSchema.safeParse({ id, price });
  if (!parsed.success) {
    return fail(
      z.flattenError(parsed.error).fieldErrors.price?.[0] ?? "Please enter a valid price.",
    );
  }
  if (isDemoMode()) return fail(PREVIEW_NOT_SAVED);

  const { data, error } = await ctx.supabase
    .from("products")
    .update({ price: Number(parsed.data.price) })
    .eq("id", parsed.data.id)
    .select("slug")
    .maybeSingle();
  if (error) return fail(friendlyDbError(error));
  if (!data) return fail("This product no longer exists.");

  revalidateProducts([data.slug]);
  return { ok: true, message: "Price updated" };
}

async function setFlag(
  id: string,
  field: "is_published" | "is_featured",
  value: boolean,
): Promise<ActionResult> {
  const ctx = await assertAdmin();
  if (!ctx) return fail(NOT_ALLOWED);
  if (!idSchema.safeParse(id).success || typeof value !== "boolean") {
    return fail("Something went wrong. Please reload the page.");
  }
  if (isDemoMode()) return fail(PREVIEW_NOT_SAVED);

  const { data, error } = await ctx.supabase
    .from("products")
    .update(field === "is_published" ? { is_published: value } : { is_featured: value })
    .eq("id", id)
    .select("slug")
    .maybeSingle();
  if (error) return fail(friendlyDbError(error));
  if (!data) return fail("This product no longer exists.");

  revalidateProducts([data.slug]);
  const messages = {
    is_published: value ? "Product is now visible on the website" : "Product is now hidden",
    is_featured: value ? "Added to featured products" : "Removed from featured products",
  };
  return { ok: true, message: messages[field] };
}

export async function setPublished(id: string, value: boolean): Promise<ActionResult> {
  return setFlag(id, "is_published", value);
}

export async function setFeatured(id: string, value: boolean): Promise<ActionResult> {
  return setFlag(id, "is_featured", value);
}

/** Deletes the product, its photo rows (cascade) and its photo files. */
export async function deleteProduct(id: string): Promise<ActionResult> {
  const ctx = await assertAdmin();
  if (!ctx) return fail(NOT_ALLOWED);
  if (!idSchema.safeParse(id).success) return fail("This product was not found.");
  if (isDemoMode()) return fail(PREVIEW_NOT_SAVED);
  const { supabase } = ctx;

  const { data: images } = await supabase
    .from("product_images")
    .select("storage_path")
    .eq("product_id", id);

  const { data, error } = await supabase
    .from("products")
    .delete()
    .eq("id", id)
    .select("slug")
    .maybeSingle();
  if (error) return fail(friendlyDbError(error));
  if (!data) return fail("This product was already deleted.");

  await removeFiles(
    supabase,
    (images ?? []).flatMap((i) => (i.storage_path ? [i.storage_path] : [])),
  );
  revalidateProducts([data.slug]);
  return { ok: true, message: "Product deleted" };
}

/**
 * Removes freshly uploaded files that the owner took out of a form before
 * saving. Files still used by a product or by the site settings are never deleted.
 */
export async function discardUploads(paths: string[]): Promise<ActionResult> {
  const ctx = await assertAdmin();
  if (!ctx) return fail(NOT_ALLOWED);
  if (isDemoMode()) return { ok: true }; // nothing was uploaded in preview mode

  const candidates = z
    .array(z.string().regex(/^(products|site)\/[a-zA-Z0-9-]+\.(webp|jpe?g|png)$/))
    .max(50)
    .safeParse(paths);
  if (!candidates.success || candidates.data.length === 0) return { ok: true };

  const [{ data: inUse }, { data: settings }] = await Promise.all([
    ctx.supabase.from("product_images").select("storage_path").in("storage_path", candidates.data),
    ctx.supabase.from("site_settings").select("logo_url, share_image_url").maybeSingle(),
  ]);
  const used = new Set<string | null>([
    ...(inUse ?? []).map((r) => r.storage_path),
    pathFromPublicUrl(settings?.logo_url),
    pathFromPublicUrl(settings?.share_image_url),
  ]);

  await removeFiles(
    ctx.supabase,
    candidates.data.filter((p) => !used.has(p)),
  );
  return { ok: true };
}
