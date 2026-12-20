import { Mail, MapPin, Phone } from "lucide-react";
import { telHref, type VisibleContact } from "@/lib/contact";
import { cn } from "@/lib/utils";

/** Phone / email / address — each only if filled in and enabled by the owner. */
export function ContactDetails({
  contact,
  tone = "light",
  className,
}: {
  contact: VisibleContact;
  tone?: "light" | "dark";
  className?: string;
}) {
  const linkClass =
    tone === "dark"
      ? "text-white hover:text-teal underline-offset-4 hover:underline"
      : "text-teal-dark underline-offset-4 hover:underline";
  const iconClass = tone === "dark" ? "text-teal" : "text-teal-dark";

  return (
    <ul className={cn("space-y-1", className)}>
      {contact.phone && (
        <li className="flex items-center gap-3">
          <Phone className={cn("size-5 shrink-0", iconClass)} aria-hidden />
          <a
            href={telHref(contact.phone)}
            className={cn("inline-flex min-h-11 items-center font-medium", linkClass)}
          >
            {contact.phone}
          </a>
        </li>
      )}
      {contact.email && (
        <li className="flex items-center gap-3">
          <Mail className={cn("size-5 shrink-0", iconClass)} aria-hidden />
          <a
            href={`mailto:${contact.email}`}
            className={cn("inline-flex min-h-11 items-center font-medium break-all", linkClass)}
          >
            {contact.email}
          </a>
        </li>
      )}
      {contact.address && (
        <li className="flex items-start gap-3 pt-2.5">
          <MapPin className={cn("mt-0.5 size-5 shrink-0", iconClass)} aria-hidden />
          <address className="whitespace-pre-line not-italic">{contact.address}</address>
        </li>
      )}
    </ul>
  );
}

export function MapEmbed({ src, title }: { src: string; title: string }) {
  return (
    <div className="bg-subtle relative aspect-[4/3] overflow-hidden rounded-xl border sm:aspect-video">
      <iframe
        src={src}
        title={title}
        className="absolute inset-0 size-full border-0"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
    </div>
  );
}
