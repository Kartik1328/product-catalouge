import type { Metadata } from "next";
import { ContactDetails, MapEmbed } from "@/components/public/contact-details";
import { LinkButton } from "@/components/public/link-button";
import { getVisibleContact, hasAnyContact } from "@/lib/contact";
import { getSiteSettings } from "@/lib/queries/settings";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: "About us",
    description: settings.about_text?.slice(0, 160) ?? `About ${settings.business_name}`,
    alternates: { canonical: "/about" },
  };
}

export default async function AboutPage() {
  const settings = await getSiteSettings();
  const contact = getVisibleContact(settings);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold sm:text-4xl">About {settings.business_name}</h1>
      {settings.tagline && (
        <p className="text-teal-dark mt-2 text-lg font-medium">{settings.tagline}</p>
      )}

      <div className="text-ink mt-8 max-w-3xl text-lg leading-relaxed whitespace-pre-line">
        {settings.about_text?.trim() || "More about us is coming soon."}
      </div>

      <div className="mt-8">
        <LinkButton href="/products">Browse Catalogue</LinkButton>
      </div>

      {hasAnyContact(contact) && (
        <section className="mt-16 grid gap-8 border-t pt-10 md:grid-cols-2" aria-labelledby="visit">
          <div>
            <h2 id="visit" className="mb-5 text-2xl font-semibold">
              Contact &amp; location
            </h2>
            <ContactDetails contact={contact} className="text-lg" />
          </div>
          {contact.mapEmbedUrl && (
            <MapEmbed src={contact.mapEmbedUrl} title={`Map showing ${settings.business_name}`} />
          )}
        </section>
      )}
    </div>
  );
}
