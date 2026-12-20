"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
import { updatePrice } from "@/actions/products";
import { priceInputValue } from "@/lib/format";
import { normalisePrice } from "@/lib/validations/product";
import { cn } from "@/lib/utils";

/** Inline price edit: change the number, then press Save (or Enter). Esc cancels. */
export function PriceEditor({
  productId,
  productName,
  price,
}: {
  productId: string;
  productName: string;
  price: number;
}) {
  const original = priceInputValue(price);
  const [value, setValue] = useState(original);
  const [pending, startTransition] = useTransition();
  const changed = Number(normalisePrice(value)) !== price || normalisePrice(value) === "";

  function save() {
    if (!changed || pending) return;
    startTransition(async () => {
      const result = await updatePrice(productId, value);
      if (result.ok) toast.success(result.message ?? "Price updated");
      else toast.error(result.error);
    });
  }

  return (
    <form
      className="flex items-center gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="relative">
        <span className="text-ink-muted pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2">
          ₹
        </span>
        <input
          aria-label={`Price of ${productName}`}
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setValue(original)}
          className={cn(
            "focus:border-teal focus:ring-teal/30 h-11 w-32 rounded-lg border bg-white pr-2 pl-6 text-base font-semibold outline-none focus:ring-3",
            changed ? "border-teal" : "border-slate-300",
          )}
        />
      </div>
      {changed && (
        <button
          type="submit"
          disabled={pending}
          className="bg-navy hover:bg-navy-light inline-flex h-11 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Check className="size-4" aria-hidden />
          )}
          Save
        </button>
      )}
    </form>
  );
}
