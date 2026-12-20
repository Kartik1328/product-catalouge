"use server";

import { z } from "zod";

import { fail, PREVIEW_NOT_SAVED, type ActionResult } from "@/lib/action-result";
import { assertAdmin, NOT_ALLOWED } from "@/lib/auth";
import { isDemoMode } from "@/lib/env";
import { revalidateCategories } from "@/lib/revalidate";
import { categoryNameSchema } from "@/lib/validations/category";

export async function createCategory(
  name: string,
): Promise<ActionResult<{ id: string; name: string }>> {
  const ctx = await assertAdmin();
  if (!ctx) return fail(NOT_ALLOWED);

  const parsed = categoryNameSchema.safeParse(name);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid name");
  if (isDemoMode()) return fail(PREVIEW_NOT_SAVED);

  // New categories go to the end of the list.
  const { data: last } = await ctx.supabase
    .from("categories")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await ctx.supabase
    .from("categories")
    .insert({ name: parsed.data, sort_order: (last?.sort_order ?? 0) + 1 })
    .select("id, name")
    .single();

  if (error) {
    return fail(
      error.code === "23505"
        ? "A category with this name already exists."
        : "Sorry, we couldn't add the category. Please try again.",
    );
  }

  revalidateCategories();
  return { ok: true, message: `Category “${data.name}” added`, data };
}

const idSchema = z.uuid();

export async function renameCategory(id: string, name: string): Promise<ActionResult> {
  const ctx = await assertAdmin();
  if (!ctx) return fail(NOT_ALLOWED);
  if (!idSchema.safeParse(id).success) return fail("This category was not found.");

  const parsed = categoryNameSchema.safeParse(name);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid name");
  if (isDemoMode()) return fail(PREVIEW_NOT_SAVED);

  const { data, error } = await ctx.supabase
    .from("categories")
    .update({ name: parsed.data })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return fail(
      error.code === "23505"
        ? "A category with this name already exists."
        : "Sorry, we couldn't rename the category. Please try again.",
    );
  }
  if (!data) return fail("This category no longer exists.");

  revalidateCategories();
  return { ok: true, message: "Category renamed" };
}

/** Products in the category become uncategorised (ON DELETE SET NULL). */
export async function deleteCategory(id: string): Promise<ActionResult> {
  const ctx = await assertAdmin();
  if (!ctx) return fail(NOT_ALLOWED);
  if (!idSchema.safeParse(id).success) return fail("This category was not found.");
  if (isDemoMode()) return fail(PREVIEW_NOT_SAVED);

  const { data, error } = await ctx.supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return fail("Sorry, we couldn't delete the category. Please try again.");
  if (!data) return fail("This category was already deleted.");

  revalidateCategories();
  return { ok: true, message: "Category deleted" };
}

export async function reorderCategories(ids: string[]): Promise<ActionResult> {
  const ctx = await assertAdmin();
  if (!ctx) return fail(NOT_ALLOWED);

  const parsed = z.array(idSchema).max(500).safeParse(ids);
  if (!parsed.success) return fail("Something went wrong. Please reload the page.");
  if (isDemoMode()) return fail(PREVIEW_NOT_SAVED);

  const { error } = await ctx.supabase.rpc("admin_reorder_categories", { p_ids: parsed.data });
  if (error) return fail("Sorry, we couldn't save the new order. Please try again.");

  revalidateCategories();
  return { ok: true, message: "Order saved" };
}
