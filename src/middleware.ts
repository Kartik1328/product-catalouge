import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Protects every /admin route except the login page. This is the first gate;
 * admin layouts and every server action check is_admin() again on the server.
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isLogin = pathname === "/admin/login";

  if (!isSupabaseConfigured()) {
    if (isLogin) return NextResponse.next();
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const { getResponse, user, supabase } = await updateSession(request);

  const redirectTo = (path: string) => {
    const res = NextResponse.redirect(new URL(path, request.url));
    // Keep any refreshed auth cookies.
    getResponse()
      .cookies.getAll()
      .forEach((c) => res.cookies.set(c));
    return res;
  };

  if (isLogin) {
    return user ? redirectTo("/admin") : getResponse();
  }

  if (!user) {
    return redirectTo(`/admin/login?next=${encodeURIComponent(pathname + search)}`);
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) {
    await supabase.auth.signOut();
    return redirectTo("/admin/login?denied=1");
  }

  const response = getResponse();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
