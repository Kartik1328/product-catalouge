/**
 * VIEW-ONLY guard. Fails (exit 1) if any commerce wording or payment code
 * appears in src/. The public site is a showroom: no cart, checkout, ordering
 * or payments — see docs/BUILD_PROMPT.md section 1.
 *
 * Run: npm run check:no-commerce  (also runs before every `npm run build`)
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

const ROOT = join(process.cwd(), "src");
const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".css", ".json", ".md", ".mdx"]);

const FORBIDDEN: { label: string; pattern: RegExp }[] = [
  { label: "cart", pattern: /\bcarts?\b/i },
  { label: "checkout", pattern: /\bcheck[\s-]?out\b/i },
  { label: "razorpay", pattern: /razorpay/i },
  { label: "stripe", pattern: /\bstripe\b/i },
  { label: "paypal", pattern: /paypal/i },
  { label: "add to cart", pattern: /add\s+to\s+(cart|bag|basket)/i },
  { label: "buy now", pattern: /\bbuy\s+now\b/i },
  { label: "order now", pattern: /\border\s+now\b/i },
  { label: "place order", pattern: /\bplace\s+(an\s+)?order\b/i },
  { label: "payment", pattern: /\bpayments?\b|\bpay\s+now\b/i },
  { label: "upi", pattern: /\bupi\b/i },
  { label: "basket", pattern: /\bbasket\b/i },
];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return walk(full);
    return EXTENSIONS.has(extname(full)) ? [full] : [];
  });
}

const violations: string[] = [];

for (const file of walk(ROOT)) {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const { label, pattern } of FORBIDDEN) {
      if (pattern.test(line)) {
        violations.push(`${relative(process.cwd(), file)}:${i + 1}  [${label}]  ${line.trim()}`);
      }
    }
  });
}

if (violations.length > 0) {
  console.error("✖ View-only check failed. Commerce wording/code found in src/:\n");
  console.error(violations.join("\n"));
  console.error("\nThis site must not have cart, checkout, ordering or payment features.");
  process.exit(1);
}

console.log("✔ View-only check passed: no commerce wording or payment code in src/.");
