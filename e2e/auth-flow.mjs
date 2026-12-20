import puppeteer from "puppeteer-core";
import { LAUNCH_OPTIONS } from "./chrome.mjs";
const base = process.argv[2];
const browser = await puppeteer.launch(LAUNCH_OPTIONS);
let fails = 0;
const check = (name, ok, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${extra}`);
  if (!ok) fails++;
};
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
const path = () => {
  const u = new URL(page.url());
  return u.pathname + u.search;
};
const alertText = () => page.$eval("[role=alert]", (e) => e.textContent.trim()).catch(() => null);

async function login(email, password, expectNav) {
  await page.$eval("#email", (e) => (e.value = ""));
  await page.type("#email", email);
  await page.$eval("#password", (e) => (e.value = ""));
  await page.type("#password", password);
  if (expectNav) {
    await page.click("button[type=submit]");
    await page.waitForFunction(() => location.pathname !== "/admin/login", { timeout: 10000 });
    await page.waitForSelector("main h1");
  } else {
    await page.click("button[type=submit]");
    await page.waitForSelector("[role=alert]", { timeout: 8000 });
  }
}

await page.goto(`${base}/admin/products`, { waitUntil: "load" });
check(
  "logged-out /admin/products → login with next",
  path() === "/admin/login?next=%2Fadmin%2Fproducts",
  path(),
);

await page.click("button[type=submit]");
await page.waitForSelector("#email-error");
check(
  "empty form shows field errors",
  (await page.$eval("#email-error", (e) => e.textContent)) === "Please enter your email",
);

await login("admin@test.in", "wrong-password", false);
check(
  "wrong password → generic error",
  (await alertText()) === "Wrong email or password",
  await alertText(),
);

await login("nobody@test.in", "whatever", false);
check("unknown email → same generic error", (await alertText()) === "Wrong email or password");

await login("staff@test.in", "staff-pass-123", false);
check(
  "non-admin account refused",
  (await alertText())?.includes("doesn't have access"),
  await alertText(),
);

await login("admin@test.in", "correct-horse-1", true);
check("admin login → back to requested page", path() === "/admin/products", path());

await page.goto(`${base}/admin`, { waitUntil: "load" });
const h1 = await page.$eval("h1", (e) => e.textContent);
const stats = await page.$$eval("main ul li p.text-3xl", (els) => els.map((e) => e.textContent));
check(
  "dashboard renders with counts",
  h1 === "Welcome back" && stats.length === 5,
  `${h1} ${stats.join(",")}`,
);
check(
  "logout button visible on phone",
  await page.$eval(
    "form button[type=submit]",
    (b) => b.offsetParent !== null && b.textContent.includes("Log out"),
  ),
);

await page.goto(`${base}/admin/login`, { waitUntil: "load" });
check("logged-in user visiting /admin/login → /admin", path() === "/admin", path());

await page.click("form button[type=submit]");
await page.waitForFunction(() => location.search.includes("signed_out"), { timeout: 10000 });
await page.waitForSelector("main");
check(
  "logout → login page with message",
  path() === "/admin/login?signed_out=1" && (await page.content()).includes("You have logged out"),
  path(),
);
await page.goto(`${base}/admin`, { waitUntil: "load" });
check("after logout /admin is blocked", path().startsWith("/admin/login"), path());

await page.goto(`${base}/admin/login?next=//evil.example.com`, { waitUntil: "load" });
await login("admin@test.in", "correct-horse-1", true);
check("open redirect blocked (next=//evil)", path() === "/admin", page.url());
await page.click("form button[type=submit]");
await page.waitForFunction(() => location.search.includes("signed_out"), { timeout: 10000 });

for (let i = 0; i < 5; i++) await login("admin@test.in", `bad-${i}`, false);
await login("admin@test.in", "correct-horse-1", false);
check(
  "6th attempt blocked even with right password",
  (await alertText())?.startsWith("Too many attempts"),
  await alertText(),
);

const cookieless = await browser.createBrowserContext();
const p2 = await cookieless.newPage();
await p2.goto(`${base}/admin`, { waitUntil: "networkidle0" });
check("fresh visitor → login page", new URL(p2.url()).pathname === "/admin/login");

await browser.close();
console.log(fails ? `\n${fails} FAILED` : "\nALL AUTH CHECKS PASSED");
process.exit(fails ? 1 : 0);
