import type { Metadata } from "next";
import Link from "next/link";
import { Eye, EyeOff, FolderTree, Package, Plus, Star } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

async function getCounts() {
  const { supabase } = await requireAdmin();
  const count = { count: "exact", head: true } as const;

  const [total, published, featured, categories] = await Promise.all([
    supabase.from("products").select("id", count),
    supabase.from("products").select("id", count).eq("is_published", true),
    supabase.from("products").select("id", count).eq("is_featured", true),
    supabase.from("categories").select("id", count),
  ]);

  const error = total.error ?? published.error ?? featured.error ?? categories.error;
  if (error) throw new Error(`Could not load dashboard: ${error.message}`);

  const totalCount = total.count ?? 0;
  const publishedCount = published.count ?? 0;
  return {
    total: totalCount,
    published: publishedCount,
    hidden: totalCount - publishedCount,
    featured: featured.count ?? 0,
    categories: categories.count ?? 0,
  };
}

export default async function DashboardPage() {
  const counts = await getCounts();

  const stats = [
    { label: "Total products", value: counts.total, icon: Package, href: "/admin/products" },
    {
      label: "Published",
      value: counts.published,
      icon: Eye,
      href: "/admin/products?status=published",
    },
    { label: "Hidden", value: counts.hidden, icon: EyeOff, href: "/admin/products?status=hidden" },
    {
      label: "Featured",
      value: counts.featured,
      icon: Star,
      href: "/admin/products?status=featured",
    },
    { label: "Categories", value: counts.categories, icon: FolderTree, href: "/admin/categories" },
  ];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Welcome back</h1>
        <p className="text-ink-muted mt-1 text-lg">Here&apos;s a quick look at your catalogue.</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/admin/products/new"
          className="bg-navy hover:bg-navy-light inline-flex min-h-14 items-center justify-center gap-2 rounded-xl px-6 text-lg font-semibold text-white"
        >
          <Plus className="size-6" aria-hidden /> Add product
        </Link>
        <Link
          href="/admin/categories"
          className="text-navy hover:bg-subtle inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-lg font-semibold"
        >
          <FolderTree className="size-6" aria-hidden /> Manage categories
        </Link>
      </div>

      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {stats.map(({ label, value, icon: Icon, href }, i) => (
          <li key={label} className={cn(i === 0 && "col-span-2 md:col-span-1")}>
            <Link
              href={href}
              className="hover:border-teal block rounded-xl border bg-white p-5 shadow-sm transition"
            >
              <Icon className="text-teal-dark mb-3 size-6" aria-hidden />
              <p className="text-navy text-3xl font-bold">{value}</p>
              <p className="text-ink-muted mt-1">{label}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
