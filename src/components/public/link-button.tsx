import Link from "next/link";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: "bg-navy text-white hover:bg-navy-light",
  accent: "bg-teal text-navy hover:bg-teal/90",
  outline: "border border-navy/20 bg-white text-navy hover:bg-subtle",
  ghostLight: "border border-white/30 text-white hover:bg-white/10",
} as const;

/** A link styled as a large button (≥ 44px tap target). */
export function LinkButton({
  href,
  variant = "primary",
  className,
  children,
}: {
  href: string;
  variant?: keyof typeof VARIANTS;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "focus-visible:ring-teal/60 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-base font-semibold transition outline-none focus-visible:ring-3",
        VARIANTS[variant],
        className,
      )}
    >
      {children}
    </Link>
  );
}
