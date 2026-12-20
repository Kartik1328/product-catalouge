import { z } from "zod";
import { safeMapEmbedUrl } from "@/lib/contact";
import { cleanText } from "@/lib/sanitize";

const text = (max: number, label: string, multiline = false) =>
  z
    .string()
    .transform((v) => cleanText(v, { multiline }))
    .pipe(z.string().max(max, `${label} must be ${max} characters or less`));

export const settingsFormSchema = z.object({
  business_name: z
    .string()
    .transform((v) => cleanText(v))
    .pipe(
      z
        .string()
        .min(2, "Please enter the business name")
        .max(80, "Business name must be 80 characters or less"),
    ),
  tagline: text(120, "Tagline"),
  welcome_message: text(300, "Welcome message", true),
  about_text: text(5000, "About text", true),
  logo_url: z.string().max(1000),
  phone: text(30, "Phone").pipe(
    z.string().regex(/^[\d+\-\s()]*$/, "Use only numbers, spaces and + - ( )"),
  ),
  email: text(254, "Email").pipe(z.union([z.literal(""), z.email("Please enter a valid email")])),
  address: text(300, "Address", true),
  // Accepts the embed URL or the whole <iframe> code; stored as the clean URL.
  map_embed_url: z
    .string()
    .max(4000)
    .transform((v, ctx) => {
      if (!v.trim()) return "";
      const url = safeMapEmbedUrl(v);
      if (!url) {
        ctx.addIssue({
          code: "custom",
          message: "Paste the link from Google Maps → Share → Embed a map",
        });
        return z.NEVER;
      }
      return url;
    }),
  show_phone: z.boolean(),
  show_email: z.boolean(),
  show_address: z.boolean(),
  show_map: z.boolean(),
  seo_title: text(70, "Search title"),
  seo_description: text(160, "Search description", true),
  share_image_url: z.string().max(1000),
});

export type SettingsFormInput = z.input<typeof settingsFormSchema>;
export type SettingsFormOutput = z.output<typeof settingsFormSchema>;
