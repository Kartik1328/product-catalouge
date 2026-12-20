import type { Metadata } from "next";
import { FileJson, FileSpreadsheet, Info } from "lucide-react";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Export" };

export default async function ExportPage() {
  const { supabase } = await requireAdmin();
  const { count } = await supabase.from("products").select("id", { count: "exact", head: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Export and backup</h1>
        <p className="text-ink-muted mt-1">
          Download a copy of all {count ?? 0} products (published and hidden), including photo
          links.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <a
          href="/admin/export/csv"
          download
          className="hover:border-teal group flex items-start gap-4 rounded-2xl border bg-white p-6 shadow-sm transition"
        >
          <FileSpreadsheet className="text-teal-dark size-10 shrink-0" aria-hidden />
          <span>
            <span className="block text-lg font-semibold group-hover:underline">Download CSV</span>
            <span className="text-ink-muted">
              Opens in Excel or Google Sheets. Best for checking prices.
            </span>
          </span>
        </a>
        <a
          href="/admin/export/json"
          download
          className="hover:border-teal group flex items-start gap-4 rounded-2xl border bg-white p-6 shadow-sm transition"
        >
          <FileJson className="text-teal-dark size-10 shrink-0" aria-hidden />
          <span>
            <span className="block text-lg font-semibold group-hover:underline">Download JSON</span>
            <span className="text-ink-muted">
              Complete backup including categories and site settings. For your developer.
            </span>
          </span>
        </a>
      </div>

      <p className="bg-subtle text-ink flex items-start gap-3 rounded-xl border p-4">
        <Info className="text-teal-dark mt-0.5 size-5 shrink-0" aria-hidden />
        Tip: download a backup once a month and keep it somewhere safe, such as your email or Google
        Drive. The photos themselves stay online; the files contain links to them.
      </p>
    </div>
  );
}
