"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { setPublished } from "@/actions/products";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export function PublishSwitch({
  productId,
  productName,
  published,
}: {
  productId: string;
  productName: string;
  published: boolean;
}) {
  const [checked, setChecked] = useState(published);
  const [pending, startTransition] = useTransition();

  function toggle(next: boolean) {
    setChecked(next);
    startTransition(async () => {
      const result = await setPublished(productId, next);
      if (result.ok) {
        toast.success(result.message);
      } else {
        setChecked(!next);
        toast.error(result.error);
      }
    });
  }

  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5">
      <Switch
        size="lg"
        checked={checked}
        onCheckedChange={toggle}
        disabled={pending}
        aria-label={`Show ${productName} on website`}
      />
      <span
        className={cn("text-sm font-semibold", checked ? "text-teal-dark" : "text-ink-muted")}
        aria-hidden
      >
        {checked ? "Published" : "Hidden"}
      </span>
    </label>
  );
}
