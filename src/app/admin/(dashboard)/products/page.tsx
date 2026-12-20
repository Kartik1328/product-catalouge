import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus } from "lucide-react";
import { DeleteProductButton } from "@/components/admin/products/delete-product-button";
import { FeatureButton } from "@/components/admin/products/feature-button";
import { PriceEditor } from "@/components/admin/products/price-editor";
import { ProductFilters } from "@/components/admin/products/product-filters";
import { ProductThumb } from "@/components/admin/products/product-thumb";
import { PublishSwitch } from "@/components/admin/products/publish-switch";
import { cleanSearch, firstParam, parsePage } from "@/lib/catalogue";
import {
  getAdminCategories,
  listAdminProducts,
  parseStatus,
  STATUS_FILTERS,
} from "@/lib/queries/admin";
import type { ProductWithRelations } from "@/lib/types";

export const metadata: Metadata = { title: "Products" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function EditLink({ id, name }: { id: string; name: string }) {
  return (
    <Link
      href={`/admin/products/${id}`}
      className="text-navy hover:bg-subtle inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 font-medium"
      aria-label={`Edit ${name}`}
    >
      <Pencil className="size-4" aria-hidden /> Edit
    </Link>
  );
}

/** Keys reset each control's local state when the server data changes. */
function controlsFor(p: ProductWithRelations) {
  return {
    price: (
      <PriceEditor key={`price-${p.price}`} productId={p.id} productName={p.name} price={p.price} />
    ),
    publish: (
      <PublishSwitch
        key={`pub-${p.is_published}`}
        productId={p.id}
        productName={p.name}
        published={p.is_published}
      />
    ),
    feature: (
      <FeatureButton
        key={`feat-${p.is_featured}`}
        productId={p.id}
        productName={p.name}
        featured={p.is_featured}
      />
    ),
    remove: (
      <DeleteProductButton productId={p.id} productName={p.name} published={p.is_published} />
    ),
  };
}

export default async function AdminProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = cleanSearch(firstParam(params.q));
  const status = parseStatus(firstParam(params.status));
  const page = parsePage(firstParam(params.page));
  const category = firstParam(params.category);

  const categories = await getAdminCategories();
  const categoryId = categories.some((c) => c.id === category) ? (category ?? null) : null;
  const { items, total, pageCount } = await listAdminProducts({
    q,
    status,
    page,
    categoryId,
    uncategorised: category === "none",
  });

  const pageHref = (n: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (typeof v === "string") sp.set(k, v);
    sp.set("page", String(n));
    return `/admin/products?${sp.toString()}`;
  };
  const filtered = Boolean(q || category || status !== "all");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Products</h1>
          <p className="text-ink-muted mt-1">
            {total} {total === 1 ? "product" : "products"}
            {filtered ? " match your filters" : ""}
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className="bg-navy hover:bg-navy-light inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-lg font-semibold text-white"
        >
          <Plus className="size-5" aria-hidden /> Add product
        </Link>
      </div>

      <Suspense>
        <ProductFilters categories={categories} statuses={STATUS_FILTERS} />
      </Suspense>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-white p-10 text-center">
          <p className="text-lg font-semibold">
            {filtered ? "No products match your search." : "You haven't added any products yet."}
          </p>
          <p className="text-ink-muted mt-1">
            {filtered
              ? "Try a different search or filter."
              : "Add your first product to get started."}
          </p>
          {!filtered && (
            <Link
              href="/admin/products/new"
              className="bg-navy hover:bg-navy-light mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg px-5 font-semibold text-white"
            >
              <Plus className="size-5" aria-hidden /> Add product
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Phones: cards */}
          <ul className="space-y-3 md:hidden">
            {items.map((p) => {
              const c = controlsFor(p);
              return (
                <li key={p.id} className="rounded-xl border bg-white p-4 shadow-sm">
                  <div className="flex gap-3">
                    <ProductThumb url={p.images[0]?.url} className="w-24" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 font-semibold">{p.name}</p>
                      <p className="text-ink-muted text-sm">
                        {p.category?.name ?? "Uncategorised"}
                      </p>
                    </div>
                    {c.feature}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    {c.price}
                    {c.publish}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t pt-3">
                    <EditLink id={p.id} name={p.name} />
                    {c.remove}
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Tablets and desktop: table */}
          <div className="hidden overflow-x-auto rounded-xl border bg-white shadow-sm md:block">
            <table className="w-full text-left">
              <thead className="bg-subtle text-ink-muted text-sm">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-2 py-3 text-center font-medium">Featured</th>
                  <th className="px-4 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((p) => {
                  const c = controlsFor(p);
                  return (
                    <tr key={p.id} className="align-middle">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <ProductThumb url={p.images[0]?.url} />
                          <div className="min-w-0">
                            <Link
                              href={`/admin/products/${p.id}`}
                              className="hover:text-teal-dark flex min-h-11 items-center font-semibold"
                            >
                              <span className="line-clamp-2">{p.name}</span>
                            </Link>
                            <p className="text-ink-muted text-sm">
                              {p.category?.name ?? "Uncategorised"}
                              {p.sku ? ` · ${p.sku}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">{c.price}</td>
                      <td className="px-4 py-3">{c.publish}</td>
                      <td className="px-2 py-3 text-center">{c.feature}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <EditLink id={p.id} name={p.name} />
                          {c.remove}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pageCount > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between">
              {page > 1 ? (
                <Link
                  href={pageHref(page - 1)}
                  className="text-navy inline-flex min-h-11 items-center gap-1 rounded-lg border bg-white px-4 font-medium"
                >
                  <ChevronLeft className="size-5" aria-hidden /> Previous
                </Link>
              ) : (
                <span />
              )}
              <span className="text-ink-muted text-sm">
                Page {page} of {pageCount}
              </span>
              {page < pageCount ? (
                <Link
                  href={pageHref(page + 1)}
                  className="text-navy inline-flex min-h-11 items-center gap-1 rounded-lg border bg-white px-4 font-medium"
                >
                  Next <ChevronRight className="size-5" aria-hidden />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
