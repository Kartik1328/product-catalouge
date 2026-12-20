import "server-only";

import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

export type AdminContext = { user: User; supabase: ServerClient };

/**
 * The logged-in user, if they are an admin. Verifies the session with Supabase
 * Auth (getUser, not getSession) and checks is_admin() in the database.
 * Deduplicated per request.
 */
export const getAdminContext = cache(async (): Promise<AdminContext | null> => {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || isAdmin !== true) return null;

  return { user, supabase };
});

/** For admin pages/layouts: sends non-admins to the login page. */
export async function requireAdmin(): Promise<AdminContext> {
  const ctx = await getAdminContext();
  if (!ctx) redirect("/admin/login");
  return ctx;
}

/**
 * For server actions: never trust the client. Returns the admin context or
 * null; callers return a plain-language error when null.
 */
export async function assertAdmin(): Promise<AdminContext | null> {
  return getAdminContext();
}

export const NOT_ALLOWED = "Your session has ended. Please log in again.";
