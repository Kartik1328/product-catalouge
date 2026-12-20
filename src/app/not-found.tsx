import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="text-teal-dark text-sm font-semibold tracking-widest uppercase">Error 404</p>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Page not found</h1>
      <p className="text-ink-muted mt-3 max-w-md text-lg">
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/"
          className="bg-navy hover:bg-navy-light inline-flex min-h-11 items-center justify-center rounded-lg px-5 font-semibold text-white"
        >
          Go to home page
        </Link>
        <Link
          href="/products"
          className="border-navy/20 text-navy hover:bg-subtle inline-flex min-h-11 items-center justify-center rounded-lg border px-5 font-semibold"
        >
          Browse Catalogue
        </Link>
      </div>
    </main>
  );
}
