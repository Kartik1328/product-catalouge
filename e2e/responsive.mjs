// Responsive + accessibility checks at 360 / 768 / 1280 px.
// For every page and width: no sideways scrolling, tap targets ≥ 44px,
// images have alt text, body text ≥ 16px. Saves a screenshot of each.
// Usage: node e2e/responsive.mjs <app-url> <output-dir>
import puppeteer from "puppeteer-core";
import { LAUNCH_OPTIONS } from "./chrome.mjs";

const [, , BASE, OUT] = process.argv;
const WIDTHS = [360, 768, 1280];
const PUBLIC = [
  ["home", "/"],
  ["catalogue", "/products"],
  ["search", "/products?q=steel"],
  ["product", "/products/cordless-power-drill-12v-sample"],
  ["about", "/about"],
  ["contact", "/contact"],
  ["404", "/no-such-page"],
];
const ADMIN = [
  ["admin-dashboard", "/admin"],
  ["admin-products", "/admin/products"],
  ["admin-new-product", "/admin/products/new"],
  ["admin-categories", "/admin/categories"],
  ["admin-settings", "/admin/settings"],
  ["admin-export", "/admin/export"],
];

let fails = 0;
const check = (name, ok, extra = "") => {
  if (!ok || process.env.VERBOSE)
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? `  (${extra})` : ""}`);
  if (!ok) fails++;
};

/** Runs in the page: collects layout and accessibility problems. */
function audit() {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none";
  };
  const small = [];
  for (const el of document.querySelectorAll(
    "a[href], button, input:not([type=hidden]), select, textarea, [role=switch]",
  )) {
    if (!visible(el) || el.closest("[aria-hidden=true]") || el.classList.contains("sr-only"))
      continue;
    // Stretched links: an absolutely positioned ::after makes the whole card the target.
    if (getComputedStyle(el, "::after").position === "absolute") continue;
    // Links inside a sentence follow normal text size (WCAG inline exception).
    if (el.tagName === "A" && el.closest("p") && getComputedStyle(el).display === "inline")
      continue;
    // A switch inside a label: the whole label row is the tap target.
    const target =
      el.getAttribute("role") === "switch" && el.closest("label") ? el.closest("label") : el;
    const r = target.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 43.5) {
      small.push(
        `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute("aria-label") || el.id || "").trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)}`,
      );
    }
  }
  const noAlt = [...document.querySelectorAll("img")]
    .filter((i) => !i.hasAttribute("alt"))
    .map((i) => i.src.slice(0, 60));
  return {
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    small,
    noAlt,
    bodyFont: parseFloat(getComputedStyle(document.body).fontSize),
  };
}

const browser = await puppeteer.launch(LAUNCH_OPTIONS);
const page = await browser.newPage();

async function run(pages) {
  for (const width of WIDTHS) {
    await page.setViewport({ width, height: 900, isMobile: width < 768, hasTouch: width < 768 });
    for (const [name, path] of pages) {
      await page.goto(`${BASE}${path}`, { waitUntil: "load" });
      await new Promise((res) => setTimeout(res, 300));
      const r = await page.evaluate(audit);
      const label = `${name} @${width}px`;
      check(`${label}: no sideways scrolling`, r.overflow <= 0, `${r.overflow}px`);
      check(`${label}: tap targets ≥ 44px`, r.small.length === 0, r.small.slice(0, 6).join("; "));
      check(`${label}: images have alt text`, r.noAlt.length === 0, r.noAlt.join(", "));
      check(`${label}: body text ≥ 16px`, r.bodyFont >= 16, `${r.bodyFont}px`);
      await page.screenshot({ path: `${OUT}/r-${name}-${width}.png`, fullPage: true });
    }
  }
}

await run(PUBLIC);
await page.setViewport({ width: 1280, height: 900 });
await page.goto(`${BASE}/admin/login`, { waitUntil: "load" });
await run([["admin-login", "/admin/login"]]);
await page.type("#email", "admin@test.in");
await page.type("#password", "correct-horse-1");
await page.click("form:has(#email) button[type=submit]");
await page.waitForFunction(() => location.pathname === "/admin");
await run(ADMIN);

await browser.close();
const total = (PUBLIC.length + ADMIN.length + 1) * WIDTHS.length * 4;
console.log(
  fails
    ? `\n${fails} of ${total} responsive checks FAILED`
    : `\nALL ${total} RESPONSIVE CHECKS PASSED`,
);
process.exit(fails ? 1 : 0);
