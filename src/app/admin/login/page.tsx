import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Info } from "lucide-react";
import { LoginForm } from "@/components/admin/login-form";
import { DEMO_LOGIN } from "@/lib/demo/data";
import { isDemoMode, isSupabaseConfigured } from "@/lib/env";
import { safeAdminPath } from "@/lib/validations/auth";

export const metadata: Metadata = { title: "Log in" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const nextParam = typeof params.next === "string" ? params.next : undefined;
  const next = nextParam ? safeAdminPath(nextParam) : undefined;
  const configured = isSupabaseConfigured();
  const demo = isDemoMode();

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span
            className="bg-navy font-heading mx-auto mb-4 flex size-14 items-center justify-center rounded-xl text-lg font-bold text-white"
            aria-hidden
          >
            TE
          </span>
          <h1 className="text-2xl font-bold">Catalogue admin</h1>
          <p className="text-ink-muted mt-1">Log in to manage your products and prices.</p>
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm sm:p-8">
          {params.signed_out && (
            <p className="text-teal-dark bg-teal/10 mb-5 flex items-center gap-2 rounded-lg p-3">
              <CheckCircle2 className="size-5 shrink-0" aria-hidden /> You have logged out.
            </p>
          )}
          {params.denied && (
            <p role="alert" className="text-destructive bg-destructive/5 mb-5 rounded-lg p-3">
              This account doesn&apos;t have access to manage the catalogue.
            </p>
          )}
          {!configured && (
            <p className="bg-subtle text-ink mb-5 flex items-start gap-2 rounded-lg border p-3 text-sm">
              <Info className="text-teal-dark mt-0.5 size-5 shrink-0" aria-hidden />
              The website is not connected to its database yet (Supabase settings are missing).
            </p>
          )}
          {demo && (
            <div className="mb-5 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
              <p className="font-semibold">Preview login (already filled in):</p>
              <p className="mt-1">
                Email <code className="font-semibold">{DEMO_LOGIN.email}</code>
                <br />
                Password <code className="font-semibold">{DEMO_LOGIN.password}</code>
              </p>
              <p className="mt-2">Just tap Log in to look around the owner&apos;s dashboard.</p>
            </div>
          )}
          <LoginForm next={next} prefill={demo ? { ...DEMO_LOGIN } : undefined} />
        </div>

        <p className="text-ink-muted mt-6 text-center text-sm">
          Forgot your password? Ask your website developer to reset it.
          <br />
          <Link
            href="/"
            className="text-teal-dark mt-3 inline-flex min-h-11 items-center hover:underline"
          >
            ← Back to the website
          </Link>
        </p>
      </div>
    </main>
  );
}
