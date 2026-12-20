import { z } from "zod";
import { cleanText } from "@/lib/sanitize";

export const categoryNameSchema = z
  .string()
  .transform((v) => cleanText(v))
  .pipe(
    z
      .string()
      .min(1, "Please enter a category name")
      .max(80, "Category name must be 80 characters or less"),
  );
