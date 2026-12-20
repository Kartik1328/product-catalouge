"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Download, FolderTree, LayoutDashboard, Package, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/export", label: "Export", icon: Download },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

/** Horizontal, scrollable tab bar — the same on phones and desktops. */
export function AdminNav() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  // On narrow screens, keep the current tab visible in the scrollable bar.
  useEffect(() => {
    navRef.current
      ?.querySelector<HTMLElement>("[aria-current=page]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname]);

  return (
    <nav ref={navRef} aria-label="Admin" className="[scrollbar-width:none] overflow-x-auto">
      <ul className="flex w-max gap-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 border-b-2 px-3 font-medium whitespace-nowrap transition",
                  active
                    ? "border-teal text-navy"
                    : "text-ink-muted hover:text-navy border-transparent",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
