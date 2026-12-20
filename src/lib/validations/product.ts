import { z } from "zod";
import { cleanText } from "@/lib/sanitize";

const MAX_PRICE = 9_999_999_999.99;

/** Accepts "1,25,000", "₹ 899.50", "2450" → normalised "125000" / "899.50". */
export function normalisePrice(value: string): string {
  return value.replace(/[₹,\s]/g, "");
}

export const priceSchema = z
  .string()
  .transform(normalisePrice)
  .pipe(
    z
      .string()
      .min(1, "Please enter a price")
      .regex(/^\d+(\.\d{1,2})?$/, "Enter a price like 2450 or 899.50 (numbers only)")
      .refine((v) => Number(v) <= MAX_PRICE, "That price is too large"),
  );

const optionalText = (max: number, label: string, multiline = false) =>
  z
    .string()
    .transform((v) => cleanText(v, { multiline }))
    .pipe(z.string().max(max, `${label} must be ${max} characters or less`));

export const productImageSchema = z.object({
  url: z.string().min(1).max(1000),
  storage_path: z.string().max(300).nullable(),
});

export const AVAILABILITY_VALUES = ["in_stock", "out_of_stock", "not_specified"] as const;

/** Shared by the admin form (client) and the save action (server). */
export const productFormSchema = z.object({
  name: z
    .string()
    .transform((v) => cleanText(v))
    .pipe(
      z
        .string()
        .min(2, "Please enter a product name (at least 2 letters)")
        .max(120, "Name must be 120 characters or less"),
    ),
  price: priceSchema,
  short_description: optionalText(300, "Short description"),
  description: optionalText(10_000, "Full description", true),
  category_id: z.union([z.uuid(), z.literal("")]),
  sku: optionalText(60, "Product code"),
  availability: z.enum(AVAILABILITY_VALUES),
  is_published: z.boolean(),
  is_featured: z.boolean(),
  images: z
    .array(productImageSchema)
    .min(1, "Please add at least one photo")
    .max(12, "You can add up to 12 photos")
    .refine(
      (imgs) => new Set(imgs.map((i) => i.url)).size === imgs.length,
      "The same photo was added twice",
    ),
});

export type ProductFormInput = z.input<typeof productFormSchema>;
export type ProductFormOutput = z.output<typeof productFormSchema>;

export const priceUpdateSchema = z.object({ id: z.uuid(), price: priceSchema });
