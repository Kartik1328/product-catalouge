import { AVAILABILITY_LABELS, type Availability } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Shown only when the owner has set availability. */
export function AvailabilityBadge({
  availability,
  className,
}: {
  availability: Availability;
  className?: string;
}) {
  if (availability === "not_specified") return null;

  const inStock = availability === "in_stock";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        inStock ? "bg-teal/15 text-teal-dark" : "bg-slate-100 text-slate-600",
        className,
      )}
    >
      <span
        className={cn("size-1.5 rounded-full", inStock ? "bg-teal-dark" : "bg-slate-400")}
        aria-hidden
      />
      {AVAILABILITY_LABELS[availability]}
    </span>
  );
}
