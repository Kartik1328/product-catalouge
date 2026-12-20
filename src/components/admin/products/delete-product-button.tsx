"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { EyeOff, Loader2, Trash2 } from "lucide-react";
import { deleteProduct, setPublished } from "@/actions/products";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export function DeleteProductButton({
  productId,
  productName,
  published,
  onDeleted,
}: {
  productId: string;
  productName: string;
  published: boolean;
  onDeleted?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function run(action: "delete" | "hide") {
    startTransition(async () => {
      const result =
        action === "delete" ? await deleteProduct(productId) : await setPublished(productId, false);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success(result.message);
      if (action === "delete") onDeleted?.();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-ink-muted hover:text-destructive hover:bg-destructive/5 inline-flex size-11 items-center justify-center rounded-lg"
        aria-label={`Delete ${productName}`}
        title="Delete"
      >
        <Trash2 className="size-5" aria-hidden />
      </button>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="data-[size=default]:max-w-md data-[size=default]:sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-semibold">
              Delete <em>{productName}</em>?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-ink text-base">
              This cannot be undone. Tip: use Hide instead to remove it temporarily.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            {published && (
              <Button variant="outline" onClick={() => run("hide")} disabled={pending}>
                <EyeOff className="size-4" aria-hidden /> Hide instead
              </Button>
            )}
            <Button
              onClick={() => run("delete")}
              disabled={pending}
              className="bg-destructive hover:bg-destructive/90 text-white"
            >
              {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              Delete product
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
