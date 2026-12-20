"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Search, X } from "lucide-react";

const DEBOUNCE_MS = 350;

/** Debounced search, kept in sync with `?q=` in the URL. */
export function SearchBox() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";

  const [value, setValue] = useState(urlQuery);
  const [pending, startTransition] = useTransition();
  const lastPushed = useRef(urlQuery);

  // URL changed from outside (e.g. "Clear filters"): reflect it in the box.
  useEffect(() => {
    if (urlQuery !== lastPushed.current) {
      lastPushed.current = urlQuery;
      setValue(urlQuery);
    }
  }, [urlQuery]);

  useEffect(() => {
    const next = value.trim();
    if (next === lastPushed.current) return;

    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (next) params.set("q", next);
      else params.delete("q");
      params.delete("page");
      lastPushed.current = next;
      const query = params.toString();
      startTransition(() => {
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      });
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [value, pathname, router, searchParams]);

  return (
    <div className="relative w-full">
      <label htmlFor="catalogue-search" className="sr-only">
        Search products
      </label>
      <Search
        className="text-ink-muted pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2"
        aria-hidden
      />
      <input
        id="catalogue-search"
        type="search"
        inputMode="search"
        autoComplete="off"
        placeholder="Search by name, code or description"
        value={value}
        maxLength={80}
        onChange={(e) => setValue(e.target.value)}
        className="text-ink focus:border-teal focus:ring-teal/30 h-12 w-full rounded-xl border border-slate-300 bg-white pr-12 pl-11 text-base shadow-sm outline-none placeholder:text-slate-400 focus:ring-3 [&::-webkit-search-cancel-button]:hidden"
      />
      <div className="absolute top-1/2 right-0.5 -translate-y-1/2">
        {pending ? (
          <Loader2 className="text-ink-muted m-2.5 size-5 animate-spin" aria-label="Searching" />
        ) : value ? (
          <button
            type="button"
            onClick={() => setValue("")}
            className="text-ink-muted hover:text-navy hover:bg-subtle inline-flex size-11 items-center justify-center rounded-lg"
            aria-label="Clear search"
          >
            <X className="size-5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
