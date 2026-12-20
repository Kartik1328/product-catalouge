import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AdminNav } from "@/components/admin/admin-nav";
import { LogoutButton } from "@/components/admin/logout-button";
import { PreviewBanner } from "@/components/preview-banner";
import { requireAdmin } from "@/lib/auth";

// Admin pages always show live data.
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Second gate after middleware: verifies the session and is_admin() on the server.
  const { user } = await requireAdmin();

  return (
    <div className="min-h-dvh">
      <PreviewBanner area="admin" />
      <header className="sticky top-0 z-30 border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-3 sm:px-6">
          <Link href="/admin" className="flex min-h-11 min-w-11 items-center gap-3">
            <span
              className="bg-navy font-heading flex size-9 items-center justify-center rounded-lg text-xs font-bold text-white"
              aria-hidden
            >
              TE
            </span>
            <span className="font-heading text-navy hidden font-bold sm:inline">
              Catalogue admin
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="text-teal-dark hidden min-h-11 items-center gap-1.5 px-2 font-medium hover:underline sm:inline-flex"
            >
              View website <ExternalLink className="size-4" aria-hidden />
            </Link>
            <LogoutButton />
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-2 sm:px-4">
          <AdminNav />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">{children}</main>

      <footer className="text-ink-muted mx-auto max-w-6xl px-4 pb-8 text-sm sm:px-6">
        Logged in as {user.email}
      </footer>
    </div>
  );
}
