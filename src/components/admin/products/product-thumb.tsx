import Image from "next/image";
import { ImageOff } from "lucide-react";

export function ProductThumb({ url, className }: { url: string | undefined; className?: string }) {
  return (
    <div
      className={`bg-subtle relative aspect-[4/3] shrink-0 overflow-hidden rounded-lg border ${className ?? "w-20"}`}
    >
      {url ? (
        <Image
          src={url}
          alt=""
          fill
          sizes="96px"
          unoptimized={url.endsWith(".svg")}
          className="object-cover"
        />
      ) : (
        <ImageOff className="text-ink-muted absolute inset-0 m-auto size-5" aria-hidden />
      )}
    </div>
  );
}
