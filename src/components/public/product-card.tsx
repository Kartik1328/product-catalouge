import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { ProductWithRelations } from "@/lib/types";
import { AvailabilityBadge } from "./availability-badge";
import { ProductPhoto } from "./product-photo";

const CARD_IMAGE_SIZES =
  "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw";

export function ProductCard({
  product,
  priority = false,
}: {
  product: ProductWithRelations;
  priority?: boolean;
}) {
  const main = product.images[0];

  return (
    <article className="group focus-within:ring-teal/50 relative flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition focus-within:ring-3 hover:-translate-y-0.5 hover:shadow-md">
      <div className="bg-subtle relative aspect-[4/3] overflow-hidden">
        <ProductPhoto
          src={main?.url}
          alt={product.name}
          sizes={CARD_IMAGE_SIZES}
          priority={priority}
          className="transition duration-300 group-hover:scale-[1.03]"
        />
        <AvailabilityBadge
          availability={product.availability}
          className="absolute top-3 left-3 bg-white/95 shadow-sm"
        />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="text-ink line-clamp-2 font-sans text-base leading-snug font-semibold">
          <Link
            href={`/products/${product.slug}`}
            className="outline-none after:absolute after:inset-0"
          >
            {product.name}
          </Link>
        </h3>
        {product.short_description && (
          <p className="text-ink-muted line-clamp-2 text-sm">{product.short_description}</p>
        )}
        <p className="text-navy mt-auto pt-1 text-xl font-bold tracking-tight">
          {formatPrice(product.price)}
        </p>
      </div>
    </article>
  );
}
