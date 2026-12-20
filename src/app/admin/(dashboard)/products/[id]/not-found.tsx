import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="rounded-2xl border bg-white p-10 text-center">
      <h1 className="text-xl font-bold">Product not found</h1>
      <p className="text-ink-muted mt-2">It may have been deleted.</p>
      <Link
        href="/admin/products"
        className="bg-navy mt-6 inline-flex min-h-11 items-center rounded-lg px-5 font-semibold text-white"
      >
        Back to products
      </Link>
    </div>
  );
}
