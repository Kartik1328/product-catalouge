"use client";

import { useEffect } from "react";
import "./globals.css";

// Last-resort boundary: only shown if the root layout itself fails.
// It replaces the whole document, so it renders its own <html> and <body>.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en-IN">
      <body className="bg-background text-foreground flex min-h-dvh flex-col items-center justify-center px-6 text-center font-sans antialiased">
        <title>Something went wrong | Thakur Enterprises</title>
        <h1 className="text-2xl font-bold sm:text-3xl">Sorry, something went wrong</h1>
        <p className="text-ink-muted mt-3 max-w-md text-lg">
          The website couldn&apos;t load right now. Please try again in a moment.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="bg-navy hover:bg-navy-light inline-flex min-h-11 items-center justify-center rounded-lg px-5 font-semibold text-white"
          >
            Try again
          </button>
          {/* A plain <a> forces a full reload, which is what we want after a root failure. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/"
            className="border-navy/20 text-navy hover:bg-subtle inline-flex min-h-11 items-center justify-center rounded-lg border px-5 font-semibold"
          >
            Go to home page
          </a>
        </div>
      </body>
    </html>
  );
}
