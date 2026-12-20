/**
 * Environment access. Values are read lazily so `next build` works without
 * a configured Supabase project; a clear error is thrown only when used.
 *
 * Only NEXT_PUBLIC_* values are referenced here, so this module is safe in
 * client components. No service-role key is used anywhere in this app.
 */

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env.local and fill it in.`,
    );
  }
  return value;
}

/**
 * PREVIEW MODE: the site runs on built-in sample data with no database (see src/lib/demo).
 * Turned on with NEXT_PUBLIC_DEMO_MODE=1 at build time (`npm run build:demo` / `dev:demo`).
 */
export function isDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "1";
}

/** Placeholder address in preview mode. Requests to it never leave the server. */
const DEMO_SUPABASE_URL = "http://preview.invalid";

export function getSupabaseUrl(): string {
  if (isDemoMode()) return DEMO_SUPABASE_URL;
  return required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
}

export function getSupabaseAnonKey(): string {
  if (isDemoMode()) return "preview-anon-key";
  return required("NEXT_PUBLIC_SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function getSiteUrl(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return url.replace(/\/+$/, "");
}

export function isSupabaseConfigured(): boolean {
  if (isDemoMode()) return true;
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
