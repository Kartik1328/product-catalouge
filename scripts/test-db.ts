/**
 * Database tests: applies all migrations + seed to an in-memory Postgres
 * (PGlite, no Docker needed) and checks Row Level Security, triggers and
 * constraints as an anonymous visitor, a logged-in non-admin and an admin.
 *
 * Run: npm run test:db
 */
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const ADMIN = "00000000-0000-0000-0000-00000000000a";
const USER = "00000000-0000-0000-0000-00000000000b";

type Row = Record<string, unknown>;
type Outcome = { rows: Row[]; error?: undefined } | { rows?: undefined; error: string };
type Role = "anon" | "authenticated";

const db = new PGlite();
let failures = 0;

function check(name: string, passed: boolean, detail = ""): void {
  console.log(`${passed ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!passed) failures++;
}

async function run(role: Role, userId: string | null, sql: string): Promise<Outcome> {
  await db.exec(
    `reset role; select set_config('request.jwt.claim.sub', '${userId ?? ""}', false); set role ${role};`,
  );
  try {
    const result = await db.query<Row>(sql);
    return { rows: result.rows };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  } finally {
    await db.exec("reset role");
  }
}

const first = (o: Outcome, key: string): unknown => o.rows?.[0]?.[key];
const denied = (o: Outcome): boolean => o.error !== undefined;
const noRows = (o: Outcome): boolean => o.rows !== undefined && o.rows.length === 0;

async function setup(): Promise<void> {
  await db.exec(readFileSync(join(root, "supabase/tests/supabase-stubs.sql"), "utf8"));
  const dir = join(root, "supabase/migrations");
  for (const file of readdirSync(dir).sort()) {
    await db.exec(readFileSync(join(dir, file), "utf8"));
  }
  await db.exec(readFileSync(join(root, "supabase/seed.sql"), "utf8"));
  await db.exec(`insert into public.admin_users (user_id) values ('${ADMIN}')`);
}

async function anonTests(): Promise<void> {
  check(
    "anon sees only published products",
    first(await run("anon", null, "select count(*)::int n from products"), "n") === 7,
  );
  check(
    "anon sees only images of published products",
    first(await run("anon", null, "select count(*)::int n from product_images"), "n") === 8,
  );
  check(
    "anon reads categories",
    first(await run("anon", null, "select count(*)::int n from categories"), "n") === 3,
  );
  check(
    "anon reads site settings",
    (await run("anon", null, "select * from site_settings")).rows?.length === 1,
  );
  check(
    "anon is_admin() is false",
    first(await run("anon", null, "select public.is_admin() a"), "a") === false,
  );
  check(
    "anon cannot update products",
    denied(await run("anon", null, "update products set price = 1")),
  );
  check(
    "anon cannot insert categories",
    denied(await run("anon", null, "insert into categories (name) values ('X')")),
  );
  const admins = await run("anon", null, "select * from admin_users");
  check("anon cannot read admin_users", denied(admins) || noRows(admins));
  check(
    "anon cannot upload to storage",
    denied(
      await run(
        "anon",
        null,
        "insert into storage.objects (bucket_id, name) values ('product-images', 'x')",
      ),
    ),
  );
}

async function nonAdminTests(): Promise<void> {
  check(
    "non-admin is_admin() is false",
    first(await run("authenticated", USER, "select public.is_admin() a"), "a") === false,
  );
  check(
    "non-admin sees only published products",
    first(await run("authenticated", USER, "select count(*)::int n from products"), "n") === 7,
  );
  check(
    "non-admin cannot update products",
    noRows(await run("authenticated", USER, "update products set price = 1 returning id")),
  );
  check(
    "non-admin cannot insert products",
    denied(
      await run("authenticated", USER, "insert into products (name, price) values ('Hack', 1)"),
    ),
  );
  check(
    "non-admin cannot delete categories",
    noRows(await run("authenticated", USER, "delete from categories returning id")),
  );
  check(
    "non-admin cannot update settings",
    noRows(await run("authenticated", USER, "update site_settings set phone = '1' returning id")),
  );
  check(
    "non-admin cannot make themselves admin",
    denied(
      await run("authenticated", USER, `insert into admin_users (user_id) values ('${USER}')`),
    ),
  );
  check(
    "non-admin cannot upload to storage",
    denied(
      await run(
        "authenticated",
        USER,
        "insert into storage.objects (bucket_id, name) values ('product-images', 'x')",
      ),
    ),
  );
}

async function adminTests(): Promise<void> {
  check(
    "admin sees all products (incl. hidden)",
    first(await run("authenticated", ADMIN, "select count(*)::int n from products"), "n") === 8,
  );

  const created = await run(
    "authenticated",
    ADMIN,
    "insert into products (name, price, sku) values ('  <b>Steel   Almirah</b> ', 9999, '') returning name, slug, sku",
  );
  check(
    "admin insert: HTML stripped, trimmed, slug made, empty SKU → null",
    first(created, "name") === "Steel Almirah" &&
      first(created, "slug") === "steel-almirah" &&
      first(created, "sku") === null,
    created.error ?? JSON.stringify(created.rows),
  );

  const dup = await run(
    "authenticated",
    ADMIN,
    "insert into products (name, price) values ('Steel Almirah', 1) returning slug",
  );
  check("duplicate name gets a unique slug", first(dup, "slug") === "steel-almirah-2");

  const renamed = await run(
    "authenticated",
    ADMIN,
    "update products set name = 'Steel Almirah Large' where slug = 'steel-almirah-2' returning slug",
  );
  check("renaming updates the slug", first(renamed, "slug") === "steel-almirah-large");

  check(
    "negative price is rejected",
    denied(
      await run(
        "authenticated",
        ADMIN,
        "update products set price = -1 where slug = 'steel-almirah'",
      ),
    ),
  );
  check(
    "1-character name is rejected",
    denied(await run("authenticated", ADMIN, "insert into products (name, price) values ('A', 1)")),
  );

  const bumped = await run(
    "authenticated",
    ADMIN,
    "update products set price = 10 where slug = 'steel-almirah' returning updated_at >= created_at as ok",
  );
  check("updated_at trigger runs", first(bumped, "ok") === true);

  check(
    "admin updates settings",
    (await run("authenticated", ADMIN, "update site_settings set phone = '1' returning id")).rows
      ?.length === 1,
  );
  check(
    "a second settings row is impossible",
    denied(await run("authenticated", ADMIN, "insert into site_settings (id) values (true)")),
  );
  check(
    "admin can upload to product-images",
    !denied(
      await run(
        "authenticated",
        ADMIN,
        "insert into storage.objects (bucket_id, name) values ('product-images', 'products/x.webp')",
      ),
    ),
  );
  check(
    "admin cannot write to other buckets",
    denied(
      await run(
        "authenticated",
        ADMIN,
        "insert into storage.objects (bucket_id, name) values ('other', 'x')",
      ),
    ),
  );

  await run("authenticated", ADMIN, "delete from categories where name = 'Electricals'");
  const orphans = await db.query<{ n: number }>(
    "select count(*)::int n from products where category_id is null",
  );
  check("deleting a category leaves its products uncategorised", (orphans.rows[0]?.n ?? 0) >= 2);

  await run("authenticated", ADMIN, "delete from products where sku = 'SAMPLE-HT-002'");
  const dangling = await db.query<{ n: number }>(
    "select count(*)::int n from product_images i left join products p on p.id = i.product_id where p.id is null",
  );
  check("deleting a product deletes its image rows", dangling.rows[0]?.n === 0);
}

async function rateLimitTests(): Promise<void> {
  const key = "a".repeat(64);
  const remaining = async (role: Role, userId: string | null) =>
    first(await run(role, userId, `select public.login_attempts_remaining('${key}') n`), "n");

  check("rate limit: 5 attempts allowed at first", (await remaining("anon", null)) === 5);
  for (let i = 0; i < 5; i++) {
    await run("anon", null, `select public.record_failed_login('${key}')`);
  }
  check("rate limit: blocked after 5 failures", (await remaining("anon", null)) === 0);
  check(
    "rate limit: anon cannot read login_attempts directly",
    denied(await run("anon", null, "select * from login_attempts")),
  );
  check(
    "rate limit: anon cannot clear the counter",
    denied(await run("anon", null, `select public.clear_failed_logins('${key}')`)),
  );
  check(
    "rate limit: bad key rejected",
    denied(await run("anon", null, "select public.record_failed_login('short')")),
  );
  await run("authenticated", ADMIN, `select public.clear_failed_logins('${key}')`);
  check("rate limit: cleared after successful login", (await remaining("anon", null)) === 5);
}

async function saveProductTests(): Promise<void> {
  const product = `'{"name":"Brass Diya","price":"150.50","availability":"in_stock","is_published":true}'::jsonb`;
  const imgs = (list: [string, string | null][]) =>
    `'${JSON.stringify(list.map(([url, storage_path]) => ({ url, storage_path })))}'::jsonb`;

  const denied1 = await run(
    "authenticated",
    USER,
    `select public.admin_save_product(null, ${product}, ${imgs([["u1", "p1"]])})`,
  );
  check("save_product: non-admin refused", denied(denied1));
  check(
    "save_product: anon cannot call",
    denied(
      await run("anon", null, `select public.admin_save_product(null, ${product}, '[]'::jsonb)`),
    ),
  );
  check(
    "save_product: needs at least one photo",
    denied(
      await run(
        "authenticated",
        ADMIN,
        `select public.admin_save_product(null, ${product}, '[]'::jsonb)`,
      ),
    ),
  );

  const created = await run(
    "authenticated",
    ADMIN,
    `select public.admin_save_product(null, ${product}, ${imgs([
      ["https://x/a.webp", "products/a.webp"],
      ["https://x/b.webp", "products/b.webp"],
    ])}) r`,
  );
  const res = first(created, "r") as
    { id: string; slug: string; old_slug: string | null } | undefined;
  check(
    "save_product: creates product",
    res?.slug === "brass-diya" && res.old_slug === null,
    created.error ?? "",
  );
  const id = res?.id ?? "";

  const updated = await run(
    "authenticated",
    ADMIN,
    `select public.admin_save_product('${id}', '{"name":"Brass Diya Large","price":"175","availability":"in_stock","is_published":true}'::jsonb, ${imgs(
      [
        ["https://x/c.webp", "products/c.webp"],
        ["https://x/b.webp", "products/b.webp"],
      ],
    )}) r`,
  );
  const up = first(updated, "r") as
    { slug: string; old_slug: string; removed_paths: string[] } | undefined;
  check(
    "save_product: rename returns old + new slug",
    up?.slug === "brass-diya-large" && up.old_slug === "brass-diya",
    updated.error ?? "",
  );
  check(
    "save_product: replaced photo's file is reported for deletion",
    JSON.stringify(up?.removed_paths) === JSON.stringify(["products/a.webp"]),
    JSON.stringify(up?.removed_paths),
  );
  const order = await db.query<{ url: string }>(
    `select url from product_images where product_id = '${id}' order by sort_order`,
  );
  check(
    "save_product: new photo order saved (first = main)",
    order.rows.map((r) => r.url).join(",") === "https://x/c.webp,https://x/b.webp",
  );
  const price = await db.query<{ price: string }>(
    `select price::text from products where id = '${id}'`,
  );
  check("save_product: price updated", price.rows[0]?.price === "175.00");
}

async function reorderTests(): Promise<void> {
  const ids = await db.query<{ id: string }>("select id from categories order by sort_order");
  const reversed = ids.rows.map((r) => `'${r.id}'`).reverse();
  const call = `select public.admin_reorder_categories(array[${reversed.join(",")}]::uuid[])`;

  check("reorder: non-admin refused", denied(await run("authenticated", USER, call)));
  check("reorder: anon refused", denied(await run("anon", null, call)));
  await run("authenticated", ADMIN, call);
  const after = await db.query<{ id: string }>("select id from categories order by sort_order");
  check(
    "reorder: admin saves new order",
    after.rows.map((r) => r.id).join() ===
      [...ids.rows]
        .reverse()
        .map((r) => r.id)
        .join(),
  );
}

async function main(): Promise<void> {
  await setup();
  await anonTests();
  await nonAdminTests();
  await adminTests();
  await rateLimitTests();
  await saveProductTests();
  await reorderTests();

  console.log(
    failures ? `\n✖ ${failures} database test(s) failed` : "\n✔ All database tests passed",
  );
  process.exit(failures ? 1 : 0);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
