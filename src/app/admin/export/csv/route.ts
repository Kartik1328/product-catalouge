import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/auth";
import { exportFilename, loadExportRows, toCsv } from "@/lib/export";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getAdminContext();
  if (!ctx) return NextResponse.json({ error: "Not allowed" }, { status: 401 });

  const csv = toCsv(await loadExportRows(ctx.supabase));
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exportFilename("csv")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
