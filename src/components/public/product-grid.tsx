import type { ProductWithRelations } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ProductCard } from "./product-card";

/** 1 col phone · 2 small tablet · 3 tablet · 4 desktop. */
export const GRID_CLASSES = "grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4";

export function ProductGrid({
  products,
  className,
  priorityCount = 0,
}: {
  products: ProductWithRelations[];
  className?: string;
  priorityCount?: number;
}) {
  return (
    <ul className={cn(GRID_CLASSES, className)}>
      {products.map((product, i) => (
        <li key={product.id} className="flex">
          <div className="w-full">
            <ProductCard product={product} priority={i < priorityCount} />
          </div>
        </li>
      ))}
    </ul>
  );
}
