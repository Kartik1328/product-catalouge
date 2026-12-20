/** What every server action returns to the admin UI. Messages are plain language. */
export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };

export function fail(
  error: string,
  fieldErrors?: Record<string, string[] | undefined>,
): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}

/** Shown instead of saving when the site runs in preview mode (no database). */
export const PREVIEW_NOT_SAVED =
  "This is a preview, so changes aren't saved. On the live website, this would be saved and shown to visitors within seconds.";
