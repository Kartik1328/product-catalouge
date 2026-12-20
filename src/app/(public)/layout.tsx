import type { Metadata } from "next";
import { SiteFooter } from "@/components/public/site-footer";
import { SiteHeader } from "@/components/public/site-header";
import { PreviewBanner } from "@/components/preview-banner";
import { isSupabaseConfigured } from "@/lib/env";
import { getSiteSettings } from "@/lib/queries/settings";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const title = settings.seo_title || settings.business_name;
  const description =
    settings.seo_description || settings.tagline || `${settings.business_name} product catalogue`;

  return {
    title: { default: title, template: `%s | ${settings.business_name}` },
    description,
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: settings.business_name,
      title,
      description,
      images: settings.share_image_url ? [settings.share_image_url] : undefined,
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="bg-navy sr-only z-50 rounded-md px-4 py-3 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      {process.env.NODE_ENV !== "production" && !isSupabaseConfigured() && (
        // Development only: without this, a missing .env.local just looks like an empty catalogue.
        <div role="alert" className="bg-amber-100 px-4 py-3 text-center text-sm text-amber-950">
          <strong>Not connected to a database.</strong> Copy <code>.env.example</code> to{" "}
          <code>.env.local</code>, fill in your Supabase URL and anon key, then restart{" "}
          <code>npm run dev</code>. See docs/SETUP.md.
        </div>
      )}
      <PreviewBanner area="public" />
      <SiteHeader businessName={settings.business_name} logoUrl={settings.logo_url} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
