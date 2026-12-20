"use client";

import { useEffect } from "react";
import { RefreshCw } from "lucide-react";

export default function PublicError({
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
    <div className="mx-auto flex max-w-xl flex-col items-center px-6 py-24 text-center">
      <h1 className="text-2xl font-bold sm:text-3xl">Sorry, something went wrong</h1>
      <p className="text-ink-muted mt-3 text-lg">
        We couldn&apos;t load this page right now. Please check your internet connection and try
        again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="bg-navy hover:bg-navy-light mt-8 inline-flex min-h-11 items-center gap-2 rounded-lg px-5 font-semibold text-white"
      >
        <RefreshCw className="size-5" aria-hidden /> Try again
      </button>
    </div>
  );
}
