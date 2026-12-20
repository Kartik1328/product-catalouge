import puppeteer from "puppeteer-core";
import { LAUNCH_OPTIONS } from "./chrome.mjs";
import { writeFileSync } from "node:fs";

const BASE = process.argv[2];
const MOCK = process.argv[3];
const OUT = process.argv[4];
let fails = 0;
const check = (name, ok, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? `  (${extra})` : ""}`);
  if (!ok) fails++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const state = async () => (await fetch(`${MOCK}/__state`)).json();
const publicPage = async (path) => {
  const r = await fetch(`${BASE}${path}`);
  return { status: r.status, html: await r.text() };
};

const browser = await puppeteer.launch(LAUNCH_OPTIONS);

// Test photos: screenshots of coloured pages.
const maker = await browser.newPage();
await maker.setViewport({ width: 1200, height: 900 });
for (const [name, colour] of [
  ["photo-a", "#e11d48"],
  ["photo-b", "#2563eb"],
  ["photo-c", "#16a34a"],
]) {
  await maker.setContent(
    `<body style="margin:0;background:${colour}"><h1 style="font:bold 120px Arial;color:#fff;padding:200px">${name}</h1></body>`,
  );
  await maker.screenshot({ path: `${OUT}/${name}.png` });
}
writeFileSync(`${OUT}/notes.txt`, "not an image");
await maker.close();

const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
const toastText = async (text, timeout = 10000) => {
  try {
    await page.waitForFunction(
      (t) =>
        [...document.querySelectorAll("[data-sonner-toast]")].some((e) =>
          e.textContent.includes(t),
        ),
      { timeout },
      text,
    );
    return true;
  } catch {
    return false;
  }
};
const dismissToasts = () =>
  page
    .evaluate(() =>
      document
        .querySelectorAll("[data-sonner-toast] [data-close-button]")
        .forEach((b) => b.click()),
    )
    .then(() => sleep(600));

// ---- login
await page.goto(`${BASE}/admin/login`, { waitUntil: "load" });
await page.type("#email", "admin@test.in");
await page.type("#password", "correct-horse-1");
await page.click("button[type=submit]");
await page.waitForFunction(() => location.pathname === "/admin");

const SAVE = "form:has(#name) button[type=submit]";
// ---- 1. inline price edit → public page updates
const DRILL = "Cordless Power Drill 12V (Sample)";
const drillSlug = "cordless-power-drill-12v-sample";
check(
  "public price before edit",
  (await publicPage(`/products/${drillSlug}`)).html.includes("₹1,25,000"),
);
await publicPage("/products"); // prime list cache

await page.goto(`${BASE}/admin/products`, { waitUntil: "load" });
const rows = await page.$$eval("table tbody tr", (r) => r.length);
check("admin list shows all products (table)", rows === 5, `${rows}`);
const priceInput = `table input[aria-label="Price of ${DRILL}"]`;
const priceSave = `table tr:has(input[aria-label="Price of ${DRILL}"]) button[type=submit]`;
await page.$eval(priceInput, (e) => {
  e.focus();
  e.select();
});
await page.type(priceInput, "99,999.50");
await page.click(priceSave);
check("toast: Price updated", await toastText("Price updated"));
const t0 = Date.now();
const after = await publicPage(`/products/${drillSlug}`);
check(
  "public product page shows NEW price immediately",
  after.html.includes("₹99,999.50"),
  `${Date.now() - t0}ms`,
);
check(
  "public catalogue shows NEW price",
  (await publicPage("/products")).html.includes("₹99,999.50"),
);

await page.$eval(priceInput, (e) => {
  e.focus();
  e.select();
});
await page.type(priceInput, "-5");
await page.click(priceSave);
check("invalid price rejected with plain message", await toastText("Enter a price like"));
await dismissToasts();

// ---- 2. publish / hide
const publishSwitch = `table [role=switch][aria-label="Show ${DRILL} on website"]`;
const drillRow = `table tr:has([aria-label="Show ${DRILL} on website"])`;
await page.click(publishSwitch);
const hiddenToast = await toastText("Product is now hidden");
if (!hiddenToast) {
  console.log(
    "toasts:",
    await page.$$eval("[data-sonner-toast]", (t) => t.map((x) => x.textContent)),
  );
  await page.screenshot({ path: `${OUT}/debug-hide.png`, fullPage: true });
}
check("toast: hidden", hiddenToast);
check("hidden product → public 404", (await publicPage(`/products/${drillSlug}`)).status === 404);
check("hidden product gone from catalogue", !(await publicPage("/products")).html.includes(DRILL));
const drillId = (
  await page.$eval(`${drillRow} a[href^="/admin/products/"]`, (a) => a.getAttribute("href"))
)
  .split("/")
  .pop();
const preview = await page.browser().newPage();
await preview.goto(`${BASE}/admin/preview/${drillId}`, { waitUntil: "load" });
check(
  "admin preview works for hidden product",
  (await preview.content()).includes("this product is hidden"),
);
await preview.close();
await dismissToasts();
await page.click(publishSwitch);
check("toast: visible again", await toastText("visible on the website"));
check("unhidden product → public 200", (await publicPage(`/products/${drillSlug}`)).status === 200);
await dismissToasts();

// ---- 3. feature
const HAMMER = "Claw Hammer 500 g (Sample)";
check("hammer not featured on home before", !(await publicPage("/")).html.includes(HAMMER));
await page.click(`table button[aria-label="Feature ${HAMMER} on home page"]`);
check("toast: featured", await toastText("Added to featured products"));
check("home page shows newly featured product", (await publicPage("/")).html.includes(HAMMER));
await dismissToasts();

// ---- 4. add product: validation, upload, save
await page.goto(`${BASE}/admin/products/new`, { waitUntil: "load" });
await page.click(SAVE);
await sleep(400);
const errs = await page.$$eval("[role=alert]", (e) => e.map((x) => x.textContent));
check(
  "empty form shows name, price and photo errors",
  errs.some((e) => e.includes("product name")) &&
    errs.some((e) => e.includes("price")) &&
    errs.some((e) => e.includes("photo")),
  errs.join(" | "),
);
const addInput = await page.$("input[type=file][multiple]");
await addInput.uploadFile(`${OUT}/notes.txt`);
check("non-image file rejected", await toastText("is not a JPG, PNG or WebP photo"));
await addInput.uploadFile(`${OUT}/photo-a.png`);
await page.waitForFunction(
  () =>
    document.querySelectorAll("li img").length === 1 &&
    !document.body.textContent.includes("Uploading…"),
  { timeout: 20000 },
);
let s = await state();
check(
  "photo compressed to WebP and uploaded",
  s.files.length === 1 && /^products\/[0-9a-f-]+\.webp$/.test(s.files[0]),
  s.files.join(","),
);
const size = (
  await fetch(`${MOCK}/storage/v1/object/public/product-images/${s.files[0]}`)
).headers.get("content-length");
check("compressed photo ≤ ~300 KB", Number(size) < 320_000, `${Math.round(size / 1024)} KB`);

await page.type("#name", "  Brass <b>Diya</b> Set  ");
await page.type("#price", "1,250");
await page.select("#category_id", "11111111-1111-4111-8111-111111111111");
await page.type("#short_description", "Hand-polished brass.");
await page.click(SAVE);
await page.waitForFunction(() => location.pathname === "/admin/products", { timeout: 15000 });
check("toast: Product added", await toastText("Product added"));
s = await state();
const diya = s.products.find((p) => p.name === "Brass Diya Set");
check("name trimmed + HTML stripped on save", !!diya, s.products.map((p) => p.name).join(","));
const diyaPage = await publicPage(`/products/${diya?.slug}`);
check(
  "new product live on public site with price",
  diyaPage.status === 200 && diyaPage.html.includes("₹1,250"),
);
const imgSrc = diyaPage.html.match(/\/_next\/image\?url=([^"&]+)/)?.[1];
const optimised = imgSrc ? await fetch(`${BASE}/_next/image?url=${imgSrc}&w=640&q=75`) : null;
check(
  "new photo served through next/image",
  optimised?.status === 200,
  `${optimised?.status} ${imgSrc} ${optimised && optimised.status !== 200 ? await optimised.text() : ""}`,
);
await dismissToasts();

// ---- 5. edit: add 2nd photo, make main, save → order; then replace → old file deleted
const diyaId = s.images.find((i) => i.storage_path === s.files[0]).product_id;
await page.goto(`${BASE}/admin/products/${diyaId}`, { waitUntil: "load" });
await (await page.$("input[type=file][multiple]")).uploadFile(`${OUT}/photo-b.png`);
await page.waitForFunction(
  () =>
    document.querySelectorAll("li img").length === 2 &&
    !document.body.textContent.includes("Uploading…"),
  { timeout: 20000 },
);
await page.click("button::-p-text(Make main)");
await page.click(SAVE);
await page.waitForFunction(() => location.pathname === "/admin/products", { timeout: 15000 });
s = await state();
const diyaImgs = s.images
  .filter((i) => i.product_id === diyaId)
  .sort((a, b) => a.sort_order - b.sort_order);
const [fileA] = s.files;
check(
  "second photo made main (order saved)",
  diyaImgs.length === 2 && diyaImgs[0].storage_path !== fileA,
  diyaImgs.map((i) => i.storage_path).join(","),
);
const mainBefore = diyaImgs[0].storage_path;

await page.goto(`${BASE}/admin/products/${diyaId}`, { waitUntil: "load" });
const replaceInputs = await page.$$("li input[type=file]:not([multiple])");
await replaceInputs[0].uploadFile(`${OUT}/photo-c.png`);
check("toast: Photo replaced", await toastText("Photo replaced"));
await page.click(SAVE);
await page.waitForFunction(() => location.pathname === "/admin/products", { timeout: 15000 });
s = await state();
check(
  "replaced photo's old file deleted from storage",
  !s.files.includes(mainBefore),
  `files=${s.files.length}`,
);
const newMain = s.images
  .filter((i) => i.product_id === diyaId)
  .sort((a, b) => a.sort_order - b.sort_order)[0];
const diyaHtml = (await publicPage(`/products/${diya.slug}`)).html;
check(
  "public page shows the NEW photo",
  diyaHtml.includes(encodeURIComponent(newMain.url)) || diyaHtml.includes(newMain.url),
);

// ---- 6. unsaved upload removed before save → file discarded
await page.goto(`${BASE}/admin/products/${diyaId}`, { waitUntil: "load" });
const filesBefore = (await state()).files.length;
await (await page.$("input[type=file][multiple]")).uploadFile(`${OUT}/photo-a.png`);
await page.waitForFunction(
  () =>
    document.querySelectorAll("li img").length === 3 &&
    !document.body.textContent.includes("Uploading…"),
  { timeout: 20000 },
);
check("upload stored", (await state()).files.length === filesBefore + 1);
await page.click('button[aria-label="Remove photo 3"]');
await sleep(1500);
check("removing an unsaved upload deletes its file", (await state()).files.length === filesBefore);

// ---- 7. rename → old URL 404, new URL 200
await page.$eval("#name", (e) => (e.value = ""));
await page.type("#name", "Brass Diya Set Deluxe");
await page.click(SAVE);
await page.waitForFunction(() => location.pathname === "/admin/products", { timeout: 15000 });
check("old URL after rename → 404", (await publicPage(`/products/${diya.slug}`)).status === 404);
check(
  "new URL after rename → 200",
  (await publicPage("/products/brass-diya-set-deluxe")).status === 200,
);
await dismissToasts();

// ---- 8. delete with confirmation
const DIYA = "Brass Diya Set Deluxe";
await page.click(`table button[aria-label="Delete ${DIYA}"]`);
await page.waitForSelector("[role=alertdialog]");
const dialogText = await page.$eval("[role=alertdialog]", (d) => d.textContent);
check(
  "delete dialog wording",
  dialogText.includes(`Delete ${DIYA}?`) &&
    dialogText.includes("This cannot be undone. Tip: use Hide instead"),
  dialogText,
);
await page.screenshot({ path: `${OUT}/p-delete-dialog.png` });
await page.click("button::-p-text(Delete product)");
check("toast: Product deleted", await toastText("Product deleted"));
s = await state();
check(
  "deleted product's files removed from storage",
  !s.images.some((i) => i.product_id === diyaId) && s.files.length === 0,
  s.files.join(","),
);
check(
  "deleted product → public 404",
  (await publicPage("/products/brass-diya-set-deluxe")).status === 404,
);

// ---- screenshots
await page.goto(`${BASE}/admin/products`, { waitUntil: "load" });
await page.screenshot({ path: `${OUT}/p-list-1280.png`, fullPage: true });
await page.setViewport({ width: 360, height: 800, isMobile: true, hasTouch: true });
await page.goto(`${BASE}/admin/products`, { waitUntil: "load" });
await page.screenshot({ path: `${OUT}/p-list-360.png`, fullPage: true });
await page.goto(`${BASE}/admin/products/${drillId}`, { waitUntil: "load" });
await page.screenshot({ path: `${OUT}/p-edit-360.png`, fullPage: true });
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
check("edit form fits a 360px phone", overflow === 0, `${overflow}px`);

await browser.close();
console.log(fails ? `\n${fails} FAILED` : "\nALL PRODUCT CHECKS PASSED");
process.exit(fails ? 1 : 0);
