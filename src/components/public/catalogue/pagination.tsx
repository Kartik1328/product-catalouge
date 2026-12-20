import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { catalogueHref, type CatalogueParams } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

const linkBase =
  "inline-flex min-h-11 items-center gap-1 rounded-lg border px-4 font-medium transition";

export function Pagination({
  page,
  pageCount,
  params,
}: {
  page: number;
  pageCount: number;
  params: Omit<CatalogueParams, "page">;
}) {
  if (pageCount <= 1) return null;

  const prev = page > 1 ? catalogueHref({ ...params, page: page - 1 }) : null;
  const next = page < pageCount ? catalogueHref({ ...params, page: page + 1 }) : null;

  return (
    <nav aria-label="Pages" className="mt-10 flex items-center justify-between gap-4">
      {prev ? (
        <Link href={prev} rel="prev" className={cn(linkBase, "text-navy hover:bg-subtle bg-white")}>
          <ChevronLeft className="size-5" aria-hidden /> Previous
        </Link>
      ) : (
        <span
          className={cn(linkBase, "cursor-not-allowed border-slate-200 text-slate-400")}
          aria-disabled
        >
          <ChevronLeft className="size-5" aria-hidden /> Previous
        </span>
      )}

      <p className="text-ink-muted text-sm">
        Page <span className="text-ink font-semibold">{page}</span> of {pageCount}
      </p>

      {next ? (
        <Link href={next} rel="next" className={cn(linkBase, "text-navy hover:bg-subtle bg-white")}>
          Next <ChevronRight className="size-5" aria-hidden />
        </Link>
      ) : (
        <span
          className={cn(linkBase, "cursor-not-allowed border-slate-200 text-slate-400")}
          aria-disabled
        >
          Next <ChevronRight className="size-5" aria-hidden />
        </span>
      )}
    </nav>
  );
}
