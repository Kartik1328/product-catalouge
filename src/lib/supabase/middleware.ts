import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { demoFetch } from "@/lib/demo/backend";
import { getSupabaseAnonKey, getSupabaseUrl, isDemoMode } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Refreshes the Supabase auth session cookie and returns the current user.
 * Used by the root middleware (wired up in Phase 4 to protect /admin).
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(getSupabaseUrl(), getSupabaseAnonKey(), {
    global: isDemoMode() ? { fetch: demoFetch } : undefined,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Do not run code between createServerClient and getUser(): it validates the
  // token with Supabase Auth and refreshes it if needed.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // A getter, because later auth calls (e.g. signOut) may replace the response
  // to attach updated cookies.
  return { getResponse: () => response, user, supabase };
}
