import Link from "next/link";
import { Eye } from "lucide-react";
import { isDemoMode } from "@/lib/env";

/** Slim notice shown on every page while the site runs in preview mode (sample data). */
export function PreviewBanner({ area }: { area: "public" | "admin" }) {
  if (!isDemoMode()) return null;

  return (
    <div className="bg-amber-100 text-amber-950">
      <p className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 px-4 py-1 text-center text-sm">
        <span className="inline-flex items-center gap-1.5 py-2">
          <Eye className="size-4 shrink-0" aria-hidden />
          {area === "public" ? (
            <span>
              <strong>Preview</strong>: sample products and prices.
            </span>
          ) : (
            <span>
              <strong>Preview mode</strong>: look around freely. Changes aren&apos;t saved.
            </span>
          )}
        </span>
        {area === "public" ? (
          <Link
            href="/admin"
            className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
          >
            See the owner&apos;s dashboard →
          </Link>
        ) : (
          <Link
            href="/"
            className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
          >
            View the website →
          </Link>
        )}
      </p>
    </div>
  );
}
