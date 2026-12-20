import Link from "next/link";
import { catalogueHref, type SortKey } from "@/lib/catalogue";
import type { CategoryWithCount } from "@/lib/queries/categories";
import { cn } from "@/lib/utils";

type Props = {
  categories: CategoryWithCount[];
  active: string | undefined;
  q: string;
  sort: SortKey;
};

function buildItems({ categories, active, q, sort }: Props) {
  return [
    {
      key: "all",
      label: "All products",
      href: catalogueHref({ q, sort }),
      isActive: !active,
      count: null,
    },
    ...categories.map((c) => ({
      key: c.id,
      label: c.name,
      href: catalogueHref({ q, sort, category: c.slug }),
      isActive: active === c.slug,
      count: c.productCount,
    })),
  ];
}

/** Horizontal, scrollable chips — phones and tablets. */
export function CategoryChips(props: Props) {
  if (props.categories.length === 0) return null;
  return (
    <nav aria-label="Categories" className="-mx-4 overflow-x-auto px-4 pb-1 lg:hidden">
      <ul className="flex w-max gap-2">
        {buildItems(props).map((item) => (
          <li key={item.key}>
            <Link
              href={item.href}
              scroll={false}
              aria-current={item.isActive ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition",
                item.isActive
                  ? "border-navy bg-navy text-white"
                  : "text-ink hover:border-navy/40 border-slate-300 bg-white",
              )}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Vertical list — desktop sidebar. */
export function CategorySidebar(props: Props) {
  if (props.categories.length === 0) return null;
  return (
    <nav aria-label="Categories" className="hidden lg:block">
      <p className="text-ink-muted mb-3 text-sm font-semibold tracking-wide uppercase">
        Categories
      </p>
      <ul className="space-y-1">
        {buildItems(props).map((item) => (
          <li key={item.key}>
            <Link
              href={item.href}
              scroll={false}
              aria-current={item.isActive ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 text-[0.95rem] transition",
                item.isActive
                  ? "bg-navy font-semibold text-white"
                  : "text-ink hover:bg-subtle hover:text-navy",
              )}
            >
              <span>{item.label}</span>
              {item.count !== null && (
                <span className={cn("text-xs", item.isActive ? "text-white/80" : "text-ink-muted")}>
                  {item.count}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
