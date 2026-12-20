"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { fail, type ActionResult } from "@/lib/action-result";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, safeAdminPath, type LoginInput } from "@/lib/validations/auth";

const WRONG_DETAILS = "Wrong email or password";

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

function attemptKey(ip: string, email: string): string {
  return createHash("sha256").update(`${ip}|${email}`).digest("hex");
}

export async function signIn(input: LoginInput, next?: string): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return fail("The website is not connected to its database yet. Please contact your developer.");
  }

  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return fail(WRONG_DETAILS);
  const { email, password } = parsed.data;

  const supabase = await createClient();
  const key = attemptKey(await clientIp(), email);

  const { data: remaining, error: limitError } = await supabase.rpc("login_attempts_remaining", {
    p_key: key,
  });
  if (limitError) console.error("Rate-limit check failed:", limitError.message);
  if (remaining === 0) {
    return fail("Too many attempts. Please wait 15 minutes and try again.");
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    await supabase.rpc("record_failed_login", { p_key: key });
    return fail(WRONG_DETAILS);
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    await supabase.auth.signOut();
    await supabase.rpc("record_failed_login", { p_key: key });
    return fail("This account doesn't have access to manage the catalogue.");
  }

  await supabase.rpc("clear_failed_logins", { p_key: key });
  redirect(safeAdminPath(next));
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login?signed_out=1");
}
