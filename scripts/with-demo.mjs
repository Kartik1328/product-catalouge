// Runs a Next.js command in PREVIEW MODE: built-in sample products and a demo admin login,
// no database needed (see src/lib/demo). Saving is turned off.
//
//   npm run dev:demo      development server
//   npm run build:demo    production build (this is what Vercel runs, see vercel.json)
//   npm run start:demo    serve that build locally
import { spawn } from "node:child_process";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

const env = {
  ...process.env,
  NEXT_PUBLIC_DEMO_MODE: "1",
  NEXT_PUBLIC_SITE_URL: siteUrl,
  // Locally, keep the preview build apart from the normal one. On Vercel, use the default.
  ...(process.env.VERCEL ? {} : { NEXT_DIST_DIR: ".next-demo" }),
};

const child = spawn("npx", ["next", ...process.argv.slice(2)], {
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});
child.on("exit", (code) => process.exit(code ?? 1));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
