/**
 * Downloads every photo referenced in a JSON backup (Admin → Export → Download JSON),
 * keeping the storage folder layout, so the folder can be uploaded back as-is.
 *
 *   npm run backup:images -- path/to/thakur-enterprises-products-YYYY-MM-DD.json [out-dir]
 *
 * Default out-dir: backups/images. Files already there are skipped: a replaced photo always
 * gets a new file name, so existing files never change. The bucket is public, so no keys are
 * needed. See docs/BACKUP.md.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const MARKER = "/storage/v1/object/public/product-images/";
const CONCURRENCY = 6;

type Backup = {
  products?: { name: string; image_urls?: string[] }[];
  site_settings?: { logo_url?: string | null; share_image_url?: string | null } | null;
};

function storagePath(url: string): string | null {
  const i = url.indexOf(MARKER);
  if (i === -1) return null;
  const path = decodeURIComponent(url.slice(i + MARKER.length).split("?")[0]);
  // Only plain "folder/file.ext" paths: never write outside the output folder.
  return /^[a-z]+\/[\w-]+\.(webp|jpe?g|png)$/i.test(path) ? path : null;
}

async function main() {
  const [file, outArg] = process.argv.slice(2);
  if (!file) {
    console.error("Usage: npm run backup:images -- <backup.json> [out-dir]");
    process.exit(1);
  }
  const out = resolve(outArg ?? "backups/images");
  const backup = JSON.parse(readFileSync(file, "utf8")) as Backup;

  const urls = new Set<string>();
  for (const p of backup.products ?? []) for (const u of p.image_urls ?? []) urls.add(u);
  for (const u of [backup.site_settings?.logo_url, backup.site_settings?.share_image_url]) {
    if (u) urls.add(u);
  }

  const jobs: { url: string; dest: string }[] = [];
  let skippedOther = 0;
  for (const url of urls) {
    const path = storagePath(url);
    if (!path) {
      skippedOther++; // e.g. built-in sample images, not stored in Supabase
      continue;
    }
    const dest = join(out, path);
    if (!existsSync(dest)) jobs.push({ url, dest });
  }

  console.log(
    `${urls.size} photo links · ${jobs.length} to download · ${urls.size - jobs.length - skippedOther} already saved` +
      (skippedOther ? ` · ${skippedOther} not in storage (skipped)` : ""),
  );

  let done = 0;
  const failed: string[] = [];
  async function worker() {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      try {
        const res = await fetch(job.url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        mkdirSync(dirname(job.dest), { recursive: true });
        writeFileSync(job.dest, Buffer.from(await res.arrayBuffer()));
        done++;
      } catch (e) {
        failed.push(`${job.url} (${e instanceof Error ? e.message : String(e)})`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  console.log(`✔ Downloaded ${done} file(s) to ${out}`);
  if (failed.length) {
    console.error(`✖ ${failed.length} failed:\n  ${failed.join("\n  ")}`);
    process.exit(1);
  }
}

main();
