/** Removes HTML tags and trims. Single-line values also collapse whitespace. */
export function cleanText(value: string, { multiline = false } = {}): string {
  const noTags = value.replace(/<[^>]*>/g, "");
  return multiline
    ? noTags
        .replace(/\r\n?/g, "\n")
        .replace(/[ \t]+\n/g, "\n")
        .trim()
    : noTags.replace(/\s+/g, " ").trim();
}
