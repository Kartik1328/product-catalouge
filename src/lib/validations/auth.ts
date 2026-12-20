import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Please enter your email")
    .max(254)
    .pipe(z.email("Please enter a valid email address")),
  password: z.string().min(1, "Please enter your password").max(200),
});

export type LoginInput = z.input<typeof loginSchema>;

/** Only allow redirects back into the admin area (no open redirects). */
export function safeAdminPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/admin") || next.startsWith("//") || next.includes("\\")) {
    return "/admin";
  }
  if (next.startsWith("/admin/login")) return "/admin";
  return next;
}
