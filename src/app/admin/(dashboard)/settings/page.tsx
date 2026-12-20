import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings/settings-form";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Site settings" };

export default async function SettingsPage() {
  const { supabase } = await requireAdmin();
  const { data: settings, error } = await supabase.from("site_settings").select("*").single();
  if (error) throw new Error(`Could not load settings: ${error.message}`);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Site settings</h1>
        <p className="text-ink-muted mt-1">Your business details, contact information and logo.</p>
      </div>
      <SettingsForm key={settings.updated_at} settings={settings} />
    </div>
  );
}
