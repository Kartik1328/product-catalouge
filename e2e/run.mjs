// Runs every browser test against a production build that talks to the
// in-memory Supabase stand-in (no real Supabase project needed).
//
//   npm run test:e2e            all suites
//   npm run test:e2e -- auth    one suite (public | auth | products | settings | responsive)
//
// Needs Google Chrome (set CHROME_PATH if it isn't in the usual place).
// Screenshots go to e2e/output/.
import { spawn } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

const MOCK_PORT = 54321;
const APP_PORT = 3123;
const MOCK = `http://127.0.0.1:${MOCK_PORT}`;
const APP = `http://localhost:${APP_PORT}`;
const OUT = "e2e/output";
const BASE_BUILD = ".next-e2e-base";
const RUN_BUILD = ".next-e2e";
const env = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: MOCK,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "e2e-mock-anon-key",
  NEXT_PUBLIC_SITE_URL: APP,
  NEXT_TELEMETRY_DISABLED: "1",
};

const SUITES = {
  public: ["e2e/public-flow.mjs", APP],
  auth: ["e2e/auth-flow.mjs", APP],
  products: ["e2e/products-flow.mjs", APP, MOCK, OUT],
  settings: ["e2e/settings-flow.mjs", APP, MOCK, OUT],
  responsive: ["e2e/responsive.mjs", APP, OUT],
};

const children = new Set();
function start(cmd, args, extraEnv = {}) {
  const child = spawn(cmd, args, {
    env: { ...env, ...extraEnv },
    stdio: ["ignore", "pipe", "pipe"],
  });
  children.add(child);
  child.on("exit", () => children.delete(child));
  return child;
}
function run(cmd, args, extraEnv = {}, { quiet = false } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      env: { ...env, ...extraEnv },
      stdio: quiet ? ["ignore", "ignore", "inherit"] : "inherit",
    });
    child.on("exit", (code) => resolve(code ?? 1));
  });
}
async function waitFor(url) {
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(url);
      return;
    } catch {
      await sleep(200);
    }
  }
  throw new Error(`Timed out waiting for ${url}`);
}
/** A leftover mock on the port would serve stale data (e.g. a login lockout). Refuse to run. */
async function ensurePortFree(port) {
  const free = await new Promise((resolve) => {
    const s = createServer()
      .once("error", () => resolve(false))
      .once("listening", () => s.close(() => resolve(true)))
      .listen(port);
  });
  if (!free) {
    console.error(
      `Port ${port} is already in use (a leftover test server?). Stop it and run again.`,
    );
    process.exit(1);
  }
}
async function stop(child) {
  if (!child || child.exitCode !== null) return;
  child.kill();
  await new Promise((r) => child.once("exit", r));
}
process.on("exit", () => children.forEach((c) => c.kill()));

const only = process.argv[2];
const selected = only ? [only] : Object.keys(SUITES);
if (selected.some((s) => !SUITES[s])) {
  console.error(`Unknown suite. Choose from: ${Object.keys(SUITES).join(", ")}`);
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });

await ensurePortFree(MOCK_PORT);
await ensurePortFree(APP_PORT);
console.log("▶ Building the app against the mock Supabase…");
let mock = start("node", ["e2e/mock-supabase.mjs"]);
await waitFor(`${MOCK}/__state`);
rmSync(BASE_BUILD, { recursive: true, force: true });
const buildCode = await run(
  "npx",
  ["next", "build", "--no-lint"],
  { NEXT_DIST_DIR: BASE_BUILD },
  { quiet: true },
);
await stop(mock);
if (buildCode !== 0) process.exit(buildCode);

const results = [];
for (const name of selected) {
  console.log(`\n▶ ${name}`);
  // Fresh mock data and a fresh copy of the build (no cached pages) for each suite.
  rmSync(RUN_BUILD, { recursive: true, force: true });
  cpSync(BASE_BUILD, RUN_BUILD, { recursive: true });
  await ensurePortFree(MOCK_PORT);
  mock = start("node", ["e2e/mock-supabase.mjs"]);
  const app = start("npx", ["next", "start", "-p", String(APP_PORT)], { NEXT_DIST_DIR: RUN_BUILD });
  await waitFor(`${MOCK}/__state`);
  await waitFor(APP);
  const [script, ...args] = SUITES[name];
  results.push([name, await run("node", [script, ...args])]);
  await stop(app);
  await stop(mock);
}

console.log("\n──────── Summary ────────");
for (const [name, code] of results) console.log(`${code === 0 ? "✔" : "✖"} ${name}`);
process.exit(results.every(([, code]) => code === 0) ? 0 : 1);
