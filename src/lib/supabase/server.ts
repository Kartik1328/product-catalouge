import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { demoFetch } from "@/lib/demo/backend";
import { getSupabaseAnonKey, getSupabaseUrl, isDemoMode } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Cookie-aware client for server components, server actions and route
 * handlers. Carries the logged-in admin's session, so RLS applies as that user.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(getSupabaseUrl(), getSupabaseAnonKey(), {
    // Preview mode answers from built-in sample data instead of a database.
    global: isDemoMode() ? { fetch: demoFetch } : undefined,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component: cookies are read-only there.
          // Session refresh is handled by middleware instead.
        }
      },
    },
  });
}

/**
 * Anonymous, cookie-free client for public catalogue reads. Because it does not
 * touch cookies, public pages stay statically cacheable (ISR). RLS limits it to
 * published products.
 *
 * Every request goes through Next's data cache with the given tags, so admin
 * actions can refresh the site instantly with revalidateTag(); the 60-second
 * revalidate is a safety net.
 */
export function createPublicClient(tags: string[] = []) {
  return createPlainClient<Database>(getSupabaseUrl(), getSupabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: isDemoMode()
        ? demoFetch
        : (input: RequestInfo | URL, init?: RequestInit) =>
            fetch(input, { ...init, next: { revalidate: 60, tags } }),
    },
  });
}
