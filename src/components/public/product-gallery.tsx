"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ProductImage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ProductPhoto } from "./product-photo";

const MAIN_SIZES = "(min-width: 1024px) 50vw, 100vw";

/**
 * Swipeable on touch screens (CSS scroll-snap), with thumbnails and arrows on
 * larger screens. Works without JavaScript as a scrollable strip.
 */
export function ProductGallery({ images, name }: { images: ProductImage[]; name: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  if (images.length === 0) {
    return (
      <div className="bg-subtle relative aspect-[4/3] overflow-hidden rounded-2xl border">
        <ProductPhoto src={null} alt={name} sizes={MAIN_SIZES} />
      </div>
    );
  }

  function goTo(index: number) {
    const track = trackRef.current;
    if (!track) return;
    const clamped = Math.max(0, Math.min(images.length - 1, index));
    track.scrollTo({ left: clamped * track.clientWidth, behavior: "smooth" });
    setActive(clamped);
  }

  function onScroll() {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    setActive(Math.round(track.scrollLeft / track.clientWidth));
  }

  const multiple = images.length > 1;

  return (
    <div className="space-y-3">
      <div className="group bg-subtle relative overflow-hidden rounded-2xl border">
        <div
          ref={trackRef}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto scroll-smooth [&::-webkit-scrollbar]:hidden"
          aria-roledescription="carousel"
          aria-label={`Photos of ${name}`}
        >
          {images.map((img, i) => (
            <div
              key={img.id}
              className="relative aspect-[4/3] w-full shrink-0 snap-center"
              aria-roledescription="slide"
              aria-label={`Photo ${i + 1} of ${images.length}`}
            >
              <ProductPhoto
                src={img.url}
                alt={i === 0 ? name : `${name} — photo ${i + 1}`}
                sizes={MAIN_SIZES}
                priority={i === 0}
              />
            </div>
          ))}
        </div>

        {multiple && (
          <>
            <button
              type="button"
              onClick={() => goTo(active - 1)}
              disabled={active === 0}
              className="text-navy absolute top-1/2 left-3 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-md transition hover:bg-white disabled:opacity-0 md:flex"
              aria-label="Previous photo"
            >
              <ChevronLeft className="size-6" />
            </button>
            <button
              type="button"
              onClick={() => goTo(active + 1)}
              disabled={active === images.length - 1}
              className="text-navy absolute top-1/2 right-3 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-md transition hover:bg-white disabled:opacity-0 md:flex"
              aria-label="Next photo"
            >
              <ChevronRight className="size-6" />
            </button>

            {/* Dots — phones */}
            <div
              className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden"
              aria-hidden
            >
              {images.map((img, i) => (
                <span
                  key={img.id}
                  className={cn(
                    "h-2 rounded-full bg-white shadow transition-all",
                    i === active ? "w-5" : "w-2 opacity-60",
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Thumbnails — tablets and desktop */}
      {multiple && (
        <ul className="hidden grid-cols-5 gap-3 md:grid">
          {images.map((img, i) => (
            <li key={img.id}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === active}
                className={cn(
                  "bg-subtle focus-visible:ring-teal/50 relative block aspect-[4/3] w-full overflow-hidden rounded-lg border-2 transition outline-none focus-visible:ring-3",
                  i === active ? "border-teal" : "border-transparent opacity-70 hover:opacity-100",
                )}
              >
                <Image
                  src={img.url}
                  alt=""
                  fill
                  sizes="120px"
                  unoptimized={img.url.endsWith(".svg")}
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
