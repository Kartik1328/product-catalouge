import type { Metadata } from "next";
import { Info } from "lucide-react";
import { ContactDetails, MapEmbed } from "@/components/public/contact-details";
import { EmptyState } from "@/components/public/empty-state";
import { getVisibleContact, hasAnyContact } from "@/lib/contact";
import { getSiteSettings } from "@/lib/queries/settings";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Contact us",
  description: "Phone, email and address for enquiries.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const settings = await getSiteSettings();
  const contact = getVisibleContact(settings);
  const hasDetails = Boolean(contact.phone || contact.email || contact.address);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-bold sm:text-4xl">Contact us</h1>
      <p className="text-ink-muted mt-2 text-lg">
        Have a question about a product or its price? Get in touch.
      </p>

      <p className="bg-subtle text-ink mt-6 flex items-start gap-3 rounded-xl border p-4">
        <Info className="text-teal-dark mt-0.5 size-5 shrink-0" aria-hidden />
        This page is for enquiries only.
      </p>

      {hasAnyContact(contact) ? (
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          {hasDetails && <ContactDetails contact={contact} className="text-lg" />}
          {contact.mapEmbedUrl && (
            <MapEmbed src={contact.mapEmbedUrl} title={`Map showing ${settings.business_name}`} />
          )}
        </div>
      ) : (
        <div className="mt-10">
          <EmptyState title="Contact details coming soon" message="Please check back shortly." />
        </div>
      )}
    </div>
  );
}
