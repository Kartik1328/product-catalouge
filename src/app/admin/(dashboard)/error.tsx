"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AdminError({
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
    <div className="rounded-2xl border bg-white p-8 text-center">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="text-ink-muted mt-2">
        This page couldn&apos;t load. Check your internet connection and try again. If it keeps
        happening, contact your developer.
      </p>
      <Button onClick={reset} className="mt-6">
        Try again
      </Button>
    </div>
  );
}
