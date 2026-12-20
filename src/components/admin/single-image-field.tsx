"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { discardUploads } from "@/actions/products";
import { ALLOWED_IMAGE_TYPES } from "@/lib/storage";
import { compressAndUpload, UploadError } from "@/lib/upload-image";
import { cn } from "@/lib/utils";

/** One image (logo, share image). Value is its public URL, or "" for none. */
export function SingleImageField({
  id,
  value,
  onChange,
  emptyLabel,
  previewClassName,
}: {
  id: string;
  value: string;
  onChange: (url: string) => void;
  emptyLabel: string;
  previewClassName?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  // Files uploaded in this session and not yet saved.
  const unsaved = useRef(new Map<string, string>());

  function discard(url: string) {
    const path = unsaved.current.get(url);
    if (path) {
      unsaved.current.delete(url);
      void discardUploads([path]);
    }
  }

  async function upload(file: File) {
    setBusy(true);
    try {
      const uploaded = await compressAndUpload(file, "site");
      unsaved.current.set(uploaded.url, uploaded.storage_path);
      discard(value);
      onChange(uploaded.url);
    } catch (e) {
      toast.error(e instanceof UploadError ? e.message : "The image could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div
        className={cn(
          "bg-subtle relative flex h-24 w-48 shrink-0 items-center justify-center overflow-hidden rounded-lg border",
          previewClassName,
        )}
      >
        {busy ? (
          <Loader2 className="text-ink-muted size-6 animate-spin" aria-label="Uploading" />
        ) : value ? (
          <Image
            src={value}
            alt=""
            fill
            sizes="200px"
            className="object-contain p-2"
            unoptimized={value.startsWith("blob:")}
          />
        ) : (
          <span className="text-ink-muted px-3 text-center text-sm">{emptyLabel}</span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          id={id}
          onClick={() => input.current?.click()}
          disabled={busy}
          className="text-navy hover:bg-subtle inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 font-medium disabled:opacity-60"
        >
          {value ? (
            <RefreshCw className="size-4" aria-hidden />
          ) : (
            <ImagePlus className="size-4" aria-hidden />
          )}
          {value ? "Replace" : "Upload"}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => {
              discard(value);
              onChange("");
            }}
            disabled={busy}
            className="text-ink-muted hover:text-destructive hover:bg-destructive/5 inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-medium"
          >
            <Trash2 className="size-4" aria-hidden /> Remove
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
