import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

type ProductPhotoProps = {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
};

/**
 * A product photo that fills its (relative, fixed-ratio) parent.
 * Shows a neutral placeholder when there is no photo.
 */
export function ProductPhoto({ src, alt, sizes, priority, className }: ProductPhotoProps) {
  if (!src) {
    return (
      <div className="bg-subtle text-ink-muted absolute inset-0 flex flex-col items-center justify-center gap-2">
        <ImageOff className="size-8" aria-hidden />
        <span className="text-sm">No photo yet</span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      // SVG placeholders (sample data) are served as-is.
      unoptimized={src.endsWith(".svg")}
      className={cn("object-cover", className)}
    />
  );
}
