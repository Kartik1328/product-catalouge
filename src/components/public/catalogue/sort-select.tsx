"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { ChevronDown } from "lucide-react";
import { parseSort, SORT_OPTIONS } from "@/lib/catalogue";

export function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const current = parseSort(searchParams.get("sort") ?? undefined);

  function onChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "newest") params.delete("sort");
    else params.set("sort", value);
    params.delete("page");
    const query = params.toString();
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  }

  return (
    <div className="relative shrink-0">
      <label htmlFor="catalogue-sort" className="sr-only">
        Sort products
      </label>
      <select
        id="catalogue-sort"
        value={current}
        onChange={(e) => onChange(e.target.value)}
        aria-busy={pending}
        className="text-ink focus:border-teal focus:ring-teal/30 h-12 w-full appearance-none rounded-xl border border-slate-300 bg-white pr-10 pl-4 text-base shadow-sm outline-none focus:ring-3 sm:w-56"
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="text-ink-muted pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2"
        aria-hidden
      />
    </div>
  );
}
