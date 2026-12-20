import Link from "next/link";
import { isDemoMode } from "@/lib/env";
import { getVisibleContact, hasAnyContact } from "@/lib/contact";
import type { SiteSettings } from "@/lib/types";
import { ContactDetails } from "./contact-details";

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const contact = getVisibleContact(settings);
  const year = new Date().getFullYear();

  return (
    <footer className="bg-navy mt-20 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-heading text-xl font-bold text-white">{settings.business_name}</p>
          {settings.tagline && <p className="mt-2 max-w-xs">{settings.tagline}</p>}
        </div>

        <nav aria-label="Footer">
          <p className="mb-3 text-sm font-semibold tracking-wide text-white uppercase">Explore</p>
          <ul className="space-y-1">
            {[
              ["/products", "Catalogue"],
              ["/about", "About us"],
              ["/contact", "Contact"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="hover:text-teal inline-flex min-h-11 items-center">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {hasAnyContact(contact) && (
          <div>
            <p className="mb-3 text-sm font-semibold tracking-wide text-white uppercase">
              Get in touch
            </p>
            <ContactDetails contact={contact} tone="dark" />
          </div>
        )}
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-sm sm:px-6">
          © {year} {settings.business_name}. All rights reserved.
          {isDemoMode() && (
            <>
              {" · "}
              <Link href="/credits" className="inline-flex min-h-11 items-center underline">
                Photo credits
              </Link>
            </>
          )}
        </p>
      </div>
    </footer>
  );
}
