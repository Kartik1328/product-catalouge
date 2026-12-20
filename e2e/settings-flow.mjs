// Phase 6 browser test: categories, site settings, export.
// Usage: node e2e/settings-flow.mjs <app-url> <mock-url> <output-dir>
import puppeteer from "puppeteer-core";
import { LAUNCH_OPTIONS } from "./chrome.mjs";

const [, , BASE, MOCK, OUT] = process.argv;
let fails = 0;
const check = (name, ok, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? `  (${extra})` : ""}`);
  if (!ok) fails++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const state = async () => (await fetch(`${MOCK}/__state`)).json();
const publicHtml = async (path) => (await fetch(`${BASE}${path}`)).text();

const browser = await puppeteer.launch(LAUNCH_OPTIONS);

const maker = await browser.newPage();
await maker.setViewport({ width: 600, height: 200 });
await maker.setContent(
  `<body style="margin:0;background:#0F1E3D"><h1 style="font:bold 80px Arial;color:#fff;padding:40px;margin:0">LOGO</h1></body>`,
);
await maker.screenshot({ path: `${OUT}/logo.png` });
await maker.close();

const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
const toast = async (text) => {
  try {
    await page.waitForFunction(
      (t) =>
        [...document.querySelectorAll("[data-sonner-toast]")].some((e) =>
          e.textContent.includes(t),
        ),
      { timeout: 10000 },
      text,
    );
    return true;
  } catch {
    return false;
  }
};
const closeToasts = () =>
  page
    .evaluate(() =>
      document
        .querySelectorAll("[data-sonner-toast] [data-close-button]")
        .forEach((b) => b.click()),
    )
    .then(() => sleep(600));

await page.goto(`${BASE}/admin/login`, { waitUntil: "load" });
await page.type("#email", "admin@test.in");
await page.type("#password", "correct-horse-1");
await page.click("form:has(#email) button[type=submit]");
await page.waitForFunction(() => location.pathname === "/admin");

// ---------------- Categories
await publicHtml("/products"); // prime cache
await page.goto(`${BASE}/admin/categories`, { waitUntil: "load" });
await page.type("#new-category", "Garden Tools");
await page.click("form:has(#new-category) button[type=submit]");
check("add category toast", await toast("Garden Tools"));
await page.waitForSelector('button[aria-label="Rename Garden Tools"]');
check("new category on public catalogue", (await publicHtml("/products")).includes("Garden Tools"));
await closeToasts();

await page.click('button[aria-label="Rename Garden Tools"]');
await page.$eval("form input[id^=rename-]", (e) => e.select());
await page.type("form input[id^=rename-]", "Garden & Outdoor");
await page.keyboard.press("Enter");
check("rename toast", await toast("Category renamed"));
await page.waitForSelector('button[aria-label="Rename Garden & Outdoor"]');
const pub = await publicHtml("/products");
check(
  "renamed category on public site",
  pub.includes("Garden &amp; Outdoor") && !pub.includes("Garden Tools"),
);
await closeToasts();

await page.click('button[aria-label="Move Garden & Outdoor up"]');
check("reorder toast", await toast("Order saved"));
let s = await state();
check(
  "new order saved",
  s.categories.indexOf("Garden & Outdoor") === s.categories.length - 2,
  s.categories.join(" > "),
);
await closeToasts();

await page.click('button[aria-label="Delete Electricals"]');
await page.waitForSelector("[role=alertdialog]");
const dlg = await page.$eval("[role=alertdialog]", (d) => d.textContent);
check(
  "delete warns how many products become uncategorised",
  dlg.includes("1 product will become uncategorised"),
  dlg,
);
await page.click("button::-p-text(Delete category)");
check("delete category toast", await toast("Category deleted"));
s = await state();
check(
  "products of deleted category are uncategorised (not deleted)",
  s.productCategories.some(([name, cat]) => name.startsWith("9W LED") && cat === null),
);
await closeToasts();
await page.setViewport({ width: 360, height: 800, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/admin/categories`, { waitUntil: "load" });
await page.screenshot({ path: `${OUT}/c-categories-360.png`, fullPage: true });
check(
  "categories page fits 360px",
  (await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) === 0,
);
await page.setViewport({ width: 1280, height: 900 });

// ---------------- Settings
await publicHtml("/contact");
await page.goto(`${BASE}/admin/settings`, { waitUntil: "load" });
const clearType = async (sel, text) => {
  await page.$eval(sel, (e) => {
    e.focus();
    e.select();
  });
  await page.keyboard.press("Backspace");
  if (text) await page.type(sel, text);
};
await clearType("#email", "not-an-email");
await clearType("#map_embed_url", "https://evil.example.com/page");
await page.click("form:has(#business_name) button[type=submit]");
await sleep(500);
const errs = await page.$$eval("[role=alert]", (e) => e.map((x) => x.textContent));
check(
  "invalid email and non-Google map rejected",
  errs.some((e) => e.includes("valid email")) && errs.some((e) => e.includes("Google Maps")),
  errs.join(" | "),
);

await clearType("#email", "shop@thakur.example");
await clearType(
  "#map_embed_url",
  '<iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3&amp;x=1" width="600" height="450" style="border:0;" allowfullscreen="" loading="lazy"></iframe>',
);
await clearType("#phone", "+91 99999 11111");
// Turn the email off
const emailSwitch = await page.$$eval("label", (ls) =>
  ls.findIndex((l) => l.textContent.includes("Email on website")),
);
const labels = await page.$$("label");
await (await labels[emailSwitch].$("[role=switch]")).click();
await (await page.$("input[type=file]")).uploadFile(`${OUT}/logo.png`);
await page.waitForSelector("#logo:not([disabled])");
await page.waitForFunction(
  () => document.querySelector("img[src*='site%2F'], img[src*='/site/']"),
  {
    timeout: 20000,
  },
);
await page.click("form:has(#business_name) button[type=submit]");
check("settings saved toast", await toast("Settings saved"));
s = await state();
check(
  "map iframe code stored as clean embed URL",
  s.settings.map_embed_url === "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3&x=1",
  s.settings.map_embed_url,
);
const firstLogo = s.settings.logo_url;
check(
  "logo uploaded to site/ folder",
  /\/site\/[0-9a-f-]+\.webp$/.test(firstLogo ?? ""),
  firstLogo,
);
const contact = await publicHtml("/contact");
check("public contact shows new phone (tap-to-call)", contact.includes('href="tel:+919999911111"'));
check("public contact hides email when switched off", !contact.includes("shop@thakur.example"));
check("public contact shows map", contact.includes("https://www.google.com/maps/embed?pb=!1m18"));
check("public header shows logo", (await publicHtml("/")).includes(encodeURIComponent(firstLogo)));
await closeToasts();

await page.goto(`${BASE}/admin/settings`, { waitUntil: "load" });
await (await page.$("input[type=file]")).uploadFile(`${OUT}/logo.png`);
await page.waitForFunction(
  (old) => {
    const img = document.querySelector("img[src*='site%2F'], img[src*='/site/']");
    return img && !decodeURIComponent(img.src).includes(old.split("/").pop());
  },
  { timeout: 20000 },
  firstLogo,
);
await page.click("form:has(#business_name) button[type=submit]");
check("logo replaced toast", await toast("Settings saved"));
s = await state();
check(
  "old logo file deleted from storage",
  !s.files.includes(`site/${firstLogo.split("/").pop()}`) &&
    s.files.some((f) => f.startsWith("site/")),
  s.files.join(","),
);
await page.screenshot({ path: `${OUT}/s-settings-1280.png`, fullPage: true });

// ---------------- Export
const csv = await page.evaluate(async () => {
  const r = await fetch("/admin/export/csv");
  return {
    status: r.status,
    type: r.headers.get("content-type"),
    disp: r.headers.get("content-disposition"),
    body: await r.text(),
  };
});
check("CSV download works", csv.status === 200 && csv.type.startsWith("text/csv"), csv.disp);
check("CSV has header + all products", csv.body.split("\r\n").filter(Boolean).length === 6);
check("CSV includes image URLs", csv.body.includes("/sample/drill.svg"));
check("CSV marks uncategorised products", csv.body.includes("9W LED Bulb"));
const json = await page.evaluate(async () => (await fetch("/admin/export/json")).json());
check(
  "JSON backup has products, categories, settings",
  json.product_count === 5 &&
    json.categories.length === 3 &&
    json.site_settings?.phone === "+91 99999 11111",
);
const anon = await fetch(`${BASE}/admin/export/csv`, { redirect: "manual" });
check(
  "export blocked when logged out",
  anon.status === 307 || anon.status === 401,
  `${anon.status}`,
);

await browser.close();
console.log(fails ? `\n${fails} FAILED` : "\nALL PHASE 6 CHECKS PASSED");
process.exit(fails ? 1 : 0);
