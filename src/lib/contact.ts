import type { SiteSettings } from "@/lib/types";

/** Contact details the owner has both filled in AND switched on. */
export type VisibleContact = {
  phone: string | null;
  email: string | null;
  address: string | null;
  mapEmbedUrl: string | null;
};

function filled(value: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function getVisibleContact(settings: SiteSettings): VisibleContact {
  return {
    phone: settings.show_phone ? filled(settings.phone) : null,
    email: settings.show_email ? filled(settings.email) : null,
    address: settings.show_address ? filled(settings.address) : null,
    mapEmbedUrl: settings.show_map ? safeMapEmbedUrl(settings.map_embed_url) : null,
  };
}

export function hasAnyContact(contact: VisibleContact): boolean {
  return Boolean(contact.phone || contact.email || contact.address || contact.mapEmbedUrl);
}

/** "+91 98765 43210" → "tel:+919876543210" */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

const MAP_HOSTS = new Set(["www.google.com", "google.com", "maps.google.com"]);

/**
 * Accepts a Google Maps embed URL, or the whole `<iframe …>` code copied from
 * Google Maps → Share → Embed a map. Returns a safe https embed URL, or null for
 * anything else (so no arbitrary site can be framed on our pages).
 */
export function safeMapEmbedUrl(raw: string | null): string | null {
  if (!raw) return null;
  let src = raw.trim();
  const fromIframe = src.match(/src=["']([^"']+)["']/i);
  if (fromIframe?.[1]) src = fromIframe[1];
  src = src.replace(/&amp;/g, "&");

  try {
    const url = new URL(src);
    if (url.protocol !== "https:" || !MAP_HOSTS.has(url.hostname)) return null;
    const isEmbed =
      url.pathname.startsWith("/maps/embed") || url.searchParams.get("output") === "embed";
    return isEmbed ? url.toString() : null;
  } catch {
    return null;
  }
}
