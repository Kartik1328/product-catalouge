"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Star } from "lucide-react";
import { setFeatured } from "@/actions/products";
import { cn } from "@/lib/utils";

export function FeatureButton({
  productId,
  productName,
  featured,
}: {
  productId: string;
  productName: string;
  featured: boolean;
}) {
  const [on, setOn] = useState(featured);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !on;
    setOn(next);
    startTransition(async () => {
      const result = await setFeatured(productId, next);
      if (result.ok) {
        toast.success(result.message);
      } else {
        setOn(!next);
        toast.error(result.error);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={on}
      aria-label={
        on ? `Remove ${productName} from featured` : `Feature ${productName} on home page`
      }
      title={on ? "Featured on home page (click to remove)" : "Feature on home page"}
      className="hover:bg-subtle inline-flex size-11 items-center justify-center rounded-lg disabled:opacity-60"
    >
      <Star
        className={cn("size-6", on ? "fill-amber-400 text-amber-500" : "text-slate-400")}
        aria-hidden
      />
    </button>
  );
}
