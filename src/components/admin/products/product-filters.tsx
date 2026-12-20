"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2, Search } from "lucide-react";
import type { Category } from "@/lib/types";

const selectClass =
  "border-input focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full rounded-lg border bg-white px-3 text-base outline-none focus-visible:ring-3 sm:w-48";

export function ProductFilters({
  categories,
  statuses,
}: {
  categories: Category[];
  statuses: readonly { value: string; label: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const lastQ = useRef(params.get("q") ?? "");

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v && v !== "all") next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    const query = next.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname));
  }

  useEffect(() => {
    const value = q.trim();
    if (value === lastQ.current) return;
    const t = setTimeout(() => {
      lastQ.current = value;
      update({ q: value });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- update reads latest params
  }, [q]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative flex-1 sm:min-w-64">
        <Search
          className="text-ink-muted pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2"
          aria-hidden
        />
        <label htmlFor="admin-search" className="sr-only">
          Search by name or product code
        </label>
        <input
          id="admin-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or product code"
          className="border-input focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full rounded-lg border bg-white pr-10 pl-10 text-base outline-none focus-visible:ring-3"
        />
        {pending && (
          <Loader2 className="text-ink-muted absolute top-1/2 right-3 size-5 -translate-y-1/2 animate-spin" />
        )}
      </div>
      <label className="sr-only" htmlFor="admin-category">
        Category
      </label>
      <select
        id="admin-category"
        className={selectClass}
        value={params.get("category") ?? "all"}
        onChange={(e) => update({ category: e.target.value })}
      >
        <option value="all">All categories</option>
        <option value="none">Uncategorised</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <label className="sr-only" htmlFor="admin-status">
        Status
      </label>
      <select
        id="admin-status"
        className={selectClass}
        value={params.get("status") ?? "all"}
        onChange={(e) => update({ status: e.target.value })}
      >
        {statuses.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </div>
  );
}
