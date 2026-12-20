"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Catalogue" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader({
  businessName,
  logoUrl,
}: {
  businessName: string;
  logoUrl: string | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-20">
        <Link
          href="/"
          className="focus-visible:ring-teal/60 flex min-h-11 items-center gap-3 rounded-md outline-none focus-visible:ring-3"
          onClick={() => setOpen(false)}
        >
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt={businessName}
              width={180}
              height={48}
              className="h-10 w-auto object-contain lg:h-12"
              priority
            />
          ) : (
            <>
              <span
                className="bg-navy font-heading flex size-10 items-center justify-center rounded-lg text-sm font-bold text-white"
                aria-hidden
              >
                TE
              </span>
              <span className="font-heading text-navy text-lg leading-tight font-bold sm:text-xl">
                {businessName}
              </span>
            </>
          )}
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isActive(pathname, href) ? "page" : undefined}
                  className={cn(
                    "focus-visible:ring-teal/60 inline-flex min-h-11 items-center rounded-lg px-4 text-[0.95rem] font-medium transition outline-none focus-visible:ring-3",
                    isActive(pathname, href)
                      ? "bg-subtle text-navy"
                      : "text-ink-muted hover:text-navy hover:bg-subtle",
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          className="text-navy hover:bg-subtle focus-visible:ring-teal/60 inline-flex size-11 items-center justify-center rounded-lg outline-none focus-visible:ring-3 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t bg-white md:hidden">
          <ul className="mx-auto max-w-7xl space-y-1 px-4 py-3">
            {NAV.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(pathname, href) ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 items-center rounded-lg px-4 text-base font-medium",
                    isActive(pathname, href) ? "bg-subtle text-navy" : "text-ink hover:bg-subtle",
                  )}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
