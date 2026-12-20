// The visitor's view: browsing without login, product cards, search, category filter,
// sort, product page, and no commerce features anywhere.
//   node e2e/public-flow.mjs <app-url>
import puppeteer from "puppeteer-core";
import { LAUNCH_OPTIONS } from "./chrome.mjs";

const BASE = process.argv[2];
const browser = await puppeteer.launch(LAUNCH_OPTIONS);
let fails = 0;
const check = (name, ok, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${extra ? ` (${extra})` : ""}`);
  if (!ok) fails++;
};

// A brand-new browser profile: no cookies, never logged in.
const context = await browser.createBrowserContext();
const page = await context.newPage();
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });

/** Name, price text and photo of every product card on the page. */
const cards = () =>
  page.$$eval("article", (els) =>
    els.map((a) => ({
      name: a.querySelector("h3")?.textContent.trim() ?? "",
      price:
        [...a.querySelectorAll("p")]
          .map((p) => p.textContent.trim())
          .find((t) => t.startsWith("₹")) ?? "",
      img: a.querySelector("img")?.getAttribute("src") ?? "",
      alt: a.querySelector("img")?.getAttribute("alt") ?? "",
      href: a.querySelector("h3 a")?.getAttribute("href") ?? "",
    })),
  );
const names = async () => (await cards()).map((c) => c.name);
const waitForUrl = (fn, arg) => page.waitForFunction(fn, { timeout: 10000 }, arg);
const waitForCards = (n) =>
  page.waitForFunction(
    (n) => document.querySelectorAll("article").length === n,
    { timeout: 10000 },
    n,
  );

const COMMERCE =
  /\b(add to (cart|bag|basket)|buy now|order now|place order|pay now|checkout|check out|cart|basket|razorpay|stripe|paypal|upi)\b/i;
async function noCommerce(label) {
  const text = await page.evaluate(() => document.body.innerText);
  const buttons = await page.$$eval("button, a, input[type=submit]", (els) =>
    els.map((e) => e.textContent?.trim() || e.getAttribute("aria-label") || e.value || ""),
  );
  const hit = text.match(COMMERCE) ?? buttons.join(" | ").match(COMMERCE);
  check(`${label}: no cart / order / payment wording or buttons`, !hit, hit?.[0]);
  const forms = await page.$$eval("form", (f) => f.map((x) => x.getAttribute("role") ?? x.action));
  return forms;
}

// ── Home ─────────────────────────────────────────────────────────────
let res = await page.goto(`${BASE}/`, { waitUntil: "load" });
check("home opens without login", res.status() === 200 && new URL(page.url()).pathname === "/");
const featured = await cards();
check(
  "home shows featured products with photo, name and ₹ price",
  featured.length > 0 &&
    featured.every((c) => c.img && c.alt === c.name && c.name && /^₹[\d,]+$/.test(c.price)),
  featured.map((c) => `${c.name} ${c.price}`).join("; "),
);
await noCommerce("home");

// ── Catalogue ────────────────────────────────────────────────────────
res = await page.goto(`${BASE}/products`, { waitUntil: "load" });
check("catalogue opens without login", res.status() === 200);
// Results stream in and are revealed just after load: wait until they're visible.
await page.waitForFunction(() => /\d+ products?/.test(document.body.innerText), { timeout: 10000 });
const all = await cards();
check(
  "every product card has photo, name and ₹ price",
  all.length === 5 && all.every((c) => c.img && c.alt && c.name && /^₹[\d,]+$/.test(c.price)),
  `${all.length} cards`,
);
const drill = all.find((c) => c.name.startsWith("Cordless Power Drill"));
check("price uses Indian grouping (₹1,25,000)", drill?.price === "₹1,25,000", drill?.price);
const countText =
  (await page.evaluate(() => document.body.innerText)).match(/\d+ products?/)?.[0] ?? "";
check("result count shown", countText === "5 products", countText);
const forms = await noCommerce("catalogue");
check(
  "only the search form on the catalogue (no order forms)",
  forms.length <= 1,
  `${forms.length} form(s)`,
);

// Search (debounced, updates ?q=)
await page.type("#catalogue-search", "steel");
await waitForUrl(() => new URL(location.href).searchParams.get("q") === "steel");
await waitForCards(2);
let found = await names();
check(
  "search 'steel' finds only steel products",
  found.length === 2 && found.every((n) => /steel/i.test(n)),
  found.join("; "),
);

// Search with no results
await page.$eval("#catalogue-search", (e) => e.select());
await page.type("#catalogue-search", "zzzz-nothing");
await waitForUrl(() => new URL(location.href).searchParams.get("q") === "zzzz-nothing");
await page.waitForFunction(() => document.body.innerText.includes("No products found"), {
  timeout: 10000,
});
check("no-match search shows a friendly message", (await cards()).length === 0);

// Clear search via the button, then filter by category
await page.click("button[aria-label='Clear search']").catch(async () => {
  await page.$eval("#catalogue-search", (e) => e.select());
  await page.keyboard.press("Backspace");
});
await waitForUrl(() => !new URL(location.href).searchParams.has("q"));
await waitForCards(5);
check("clearing search shows all products again", (await cards()).length === 5);

const chip = await page.$$eval("a[aria-current], nav a, a", (links) =>
  links
    .find((a) => a.textContent.trim() === "Hardware & Tools" && a.offsetParent !== null)
    ?.getAttribute("href"),
);
await page.$$eval(
  "a",
  (links, href) =>
    links.find((a) => a.getAttribute("href") === href && a.offsetParent !== null)?.click(),
  chip,
);
await waitForUrl(() => new URL(location.href).searchParams.get("category") === "hardware-tools");
await waitForCards(2);
found = await names();
check(
  "category filter shows only that category",
  found.length === 2 &&
    found.some((n) => n.startsWith("Claw Hammer")) &&
    found.some((n) => n.startsWith("Cordless")),
  found.join("; "),
);
const h1 = await page.$eval("h1", (e) => e.textContent.trim());
check("page heading shows the category", h1 === "Hardware & Tools", h1);

// Sort (within the category): price low → high
await page.select("#catalogue-sort", "price_asc");
await waitForUrl(() => new URL(location.href).searchParams.get("sort") === "price_asc");
await page.waitForFunction(
  () => document.querySelector("article h3")?.textContent.includes("Claw Hammer"),
  { timeout: 10000 },
);
found = await names();
check(
  "sort by price works and keeps the category",
  found[0].startsWith("Claw Hammer") && found.length === 2,
  found.join("; "),
);

await page.select("#catalogue-sort", "price_desc");
await page.waitForFunction(
  () => document.querySelector("article h3")?.textContent.includes("Cordless"),
  { timeout: 10000 },
);
check("sort high → low", (await names())[0].startsWith("Cordless"));

// ── Product page ─────────────────────────────────────────────────────
res = await page.goto(`${BASE}${drill.href}`, { waitUntil: "load" });
const detail = await page.evaluate(() => ({
  h1: document.querySelector("h1")?.textContent.trim(),
  img: document.querySelector("main img")?.getAttribute("alt"),
  text: document.body.innerText,
}));
check("product page opens without login", res.status() === 200);
check(
  "product page shows photo, name and ₹ price",
  detail.h1?.startsWith("Cordless Power Drill") &&
    !!detail.img &&
    detail.text.includes("₹1,25,000"),
  detail.h1,
);
await noCommerce("product page");

// ── Contact ──────────────────────────────────────────────────────────
res = await page.goto(`${BASE}/contact`, { waitUntil: "load" });
const contact = await page.evaluate(() => ({
  text: document.body.innerText,
  tel: !!document.querySelector("main a[href^='tel:']"),
  forms: document.querySelectorAll("main form").length,
}));
check("contact page is enquiry-only", /enquiries only/i.test(contact.text), "");
check("contact page has tap-to-call and no order form", contact.tel && contact.forms === 0);
await noCommerce("contact");

// ── Nothing public asks visitors to log in or sign up ───────────────
for (const path of ["/", "/products", "/about", "/contact"]) {
  await page.goto(`${BASE}${path}`, { waitUntil: "load" });
  const loginLink = await page.$$eval("a", (as) =>
    as.some((a) =>
      /\/admin|sign ?up|register|log ?in/i.test(`${a.getAttribute("href")} ${a.textContent}`),
    ),
  );
  check(`${path}: no login / sign-up links for visitors`, !loginLink);
}

await browser.close();
console.log(fails ? `\n${fails} FAILED` : "\nALL PUBLIC CHECKS PASSED");
process.exit(fails ? 1 : 0);
