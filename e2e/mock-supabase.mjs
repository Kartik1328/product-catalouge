// In-memory stand-in for the parts of Supabase (PostgREST, Auth, Storage) the app uses.
// Test-only. Not a faithful PostgREST implementation.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

const PORT = Number(process.env.PORT ?? 54321);
const BASE = `http://127.0.0.1:${PORT}`;
const now = () => new Date().toISOString();
const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "item";

const db = {
  categories: [
    {
      id: "11111111-1111-4111-8111-111111111111",
      name: "Home & Kitchen",
      slug: "home-kitchen",
      sort_order: 1,
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Hardware & Tools",
      slug: "hardware-tools",
      sort_order: 2,
    },
    {
      id: "33333333-3333-4333-8333-333333333333",
      name: "Electricals",
      slug: "electricals",
      sort_order: 3,
    },
  ].map((c) => ({ ...c, created_at: now(), updated_at: now() })),
  products: [],
  product_images: [],
  site_settings: [
    {
      id: true,
      business_name: "Thakur Enterprises",
      tagline: "Quality products at honest prices",
      welcome_message: "Welcome! Browse our full range of products and current prices.",
      about_text: "About text.",
      logo_url: null,
      phone: "+91 98765 43210",
      email: "hello@example.com",
      address: "Shop 12, Main Market",
      map_embed_url: null,
      show_phone: true,
      show_email: true,
      show_address: true,
      show_map: true,
      seo_title: null,
      seo_description: null,
      share_image_url: null,
      updated_at: now(),
    },
  ],
};
const files = new Map(); // storage path -> Buffer
const seed = [
  ["Stainless Steel Pressure Cooker 5L (Sample)", 2450, 0, "in_stock", true, "pressure-cooker.svg"],
  ["3-Tier Steel Tiffin Box (Sample)", 680, 0, "in_stock", false, "steel-tiffin.svg"],
  ["Claw Hammer 500 g (Sample)", 375, 1, "not_specified", false, "hammer.svg"],
  ["Cordless Power Drill 12V (Sample)", 125000, 1, "in_stock", true, "drill.svg"],
  ["9W LED Bulb, pack of 4 (Sample)", 299, 2, "in_stock", false, "led-bulb.svg"],
];
seed.forEach(([name, price, cat, availability, featured, img], i) => {
  const id = randomUUID();
  db.products.push({
    id,
    name,
    slug: slugify(name),
    price,
    short_description: "Sample product.",
    description: null,
    category_id: db.categories[cat].id,
    sku: `SAMPLE-${i}`,
    availability,
    is_published: true,
    is_featured: featured,
    created_at: new Date(Date.now() - (10 - i) * 1000).toISOString(),
    updated_at: new Date(Date.now() - (10 - i) * 1000).toISOString(),
  });
  db.product_images.push({
    id: randomUUID(),
    product_id: id,
    url: `/sample/${img}`,
    storage_path: null,
    sort_order: 0,
    created_at: now(),
  });
});

// --- auth
const users = {
  "admin@test.in": {
    id: "00000000-0000-0000-0000-00000000000a",
    password: "correct-horse-1",
    admin: true,
  },
  "staff@test.in": {
    id: "00000000-0000-0000-0000-00000000000b",
    password: "staff-pass-123",
    admin: false,
  },
};
const attempts = new Map();
const tokens = new Map();
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const userObj = (email) => ({
  id: users[email].id,
  aud: "authenticated",
  role: "authenticated",
  email,
  app_metadata: {},
  user_metadata: {},
  created_at: now(),
});
/** True only for a logged-in ADMIN (stands in for RLS + is_admin()). */
const authed = (req) => {
  const email = tokens.get((req.headers.authorization ?? "").replace(/^Bearer /, ""));
  return Boolean(email && users[email].admin);
};

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
  "access-control-expose-headers": "content-range",
};
const readBody = (req) =>
  new Promise((r) => {
    const c = [];
    req.on("data", (d) => c.push(d));
    req.on("end", () => r(Buffer.concat(c)));
  });
const send = (res, status, data, headers = {}) => {
  res.writeHead(status, { "content-type": "application/json", ...CORS, ...headers });
  res.end(data === undefined ? "" : JSON.stringify(data));
};

function embed(table, row, isAdmin = false) {
  if (table === "products") {
    return {
      ...row,
      images: db.product_images.filter((i) => i.product_id === row.id),
      category: (({ id, name, slug }) => ({ id, name, slug }))(
        db.categories.find((c) => c.id === row.category_id) ?? { id: null },
      ),
    };
  }
  if (table === "categories") {
    return {
      ...row,
      products: [
        {
          count: db.products.filter((p) => p.category_id === row.id && (isAdmin || p.is_published))
            .length,
        },
      ],
    };
  }
  return row;
}
function fixCategory(r) {
  if (r.category && r.category.id === null) r.category = null;
  return r;
}

function applyFilters(rows, sp) {
  for (const [k, v] of sp) {
    if (["select", "order", "limit", "offset", "or", "columns"].includes(k)) continue;
    if (v.startsWith("eq.")) rows = rows.filter((r) => String(r[k]) === v.slice(3));
    else if (v === "is.null") rows = rows.filter((r) => r[k] === null);
    else if (v.startsWith("in.(")) {
      const set = v
        .slice(4, -1)
        .split(",")
        .map((s) => s.replace(/^"|"$/g, ""));
      rows = rows.filter((r) => set.includes(String(r[k])));
    }
  }
  const q = sp
    .get("or")
    ?.match(/%([^%]+)%/)?.[1]
    ?.toLowerCase();
  if (q)
    rows = rows.filter((r) =>
      [r.name, r.sku, r.short_description, r.description].some((f) => f?.toLowerCase().includes(q)),
    );
  return rows;
}
function applyOrder(rows, sp) {
  const first = (sp.get("order") ?? "").split(",")[0];
  const [col, dir] = first.split(".");
  if (!col) return rows;
  return [...rows].sort(
    (a, b) => (a[col] < b[col] ? -1 : a[col] > b[col] ? 1 : 0) * (dir === "desc" ? -1 : 1),
  );
}

function saveProduct(args) {
  const { p_id, p_product: p, p_images: imgs } = args;
  if (!imgs?.length) return [400, { code: "23514", message: "At least one photo is required" }];
  if (p.sku && db.products.some((x) => x.sku === p.sku && x.id !== p_id))
    return [409, { code: "23505", message: "duplicate key" }];
  let row,
    old_slug = null;
  const uniqueSlug = (base, id) => {
    let s = base,
      n = 1;
    while (db.products.some((x) => x.slug === s && x.id !== id)) s = `${base}-${++n}`;
    return s;
  };
  if (!p_id) {
    row = { id: randomUUID(), created_at: now() };
    db.products.push(row);
  } else {
    row = db.products.find((x) => x.id === p_id);
    if (!row) return [404, { code: "P0002", message: "Product not found" }];
    old_slug = row.slug;
  }
  const renamed = row.name !== p.name;
  Object.assign(row, {
    name: p.name,
    price: Number(p.price),
    short_description: p.short_description,
    description: p.description,
    category_id: p.category_id,
    sku: p.sku,
    availability: p.availability,
    is_published: p.is_published,
    is_featured: p.is_featured,
    updated_at: now(),
  });
  if (!p_id || renamed) row.slug = uniqueSlug(slugify(p.name), row.id);
  const urls = imgs.map((i) => i.url);
  const removed = db.product_images.filter((i) => i.product_id === row.id && !urls.includes(i.url));
  db.product_images = db.product_images.filter(
    (i) => !(i.product_id === row.id && !urls.includes(i.url)),
  );
  imgs.forEach((img, idx) => {
    const ex = db.product_images.find((i) => i.product_id === row.id && i.url === img.url);
    if (ex) ex.sort_order = idx;
    else
      db.product_images.push({
        id: randomUUID(),
        product_id: row.id,
        url: img.url,
        storage_path: img.storage_path,
        sort_order: idx,
        created_at: now(),
      });
  });
  return [
    200,
    {
      id: row.id,
      slug: row.slug,
      old_slug,
      removed_paths: removed.map((r) => r.storage_path).filter(Boolean),
    },
  ];
}

createServer(async (req, res) => {
  const url = new URL(req.url, BASE);
  const path = url.pathname;
  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS);
    return res.end();
  }
  const body = ["POST", "PATCH", "PUT", "DELETE"].includes(req.method)
    ? await readBody(req)
    : Buffer.alloc(0);
  const json = () => (body.length ? JSON.parse(body.toString()) : {});

  if (path === "/__state")
    return send(res, 200, {
      categories: [...db.categories].sort((a, b) => a.sort_order - b.sort_order).map((c) => c.name),
      settings: db.site_settings[0],
      productCategories: db.products.map((p) => [p.name, p.category_id]),
      files: [...files.keys()],
      products: db.products.map((p) => ({
        name: p.name,
        slug: p.slug,
        price: p.price,
        is_published: p.is_published,
        is_featured: p.is_featured,
      })),
      images: db.product_images,
    });

  // ---- auth
  if (path === "/auth/v1/token") {
    const { email, password } = json();
    if (!users[email] || users[email].password !== password)
      return send(res, 400, { code: "invalid_credentials", msg: "Invalid login credentials" });
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const token = `${b64({ alg: "HS256" })}.${b64({ sub: users[email].id, email, exp, role: "authenticated" })}.sig`;
    tokens.set(token, email);
    return send(res, 200, {
      access_token: token,
      token_type: "bearer",
      expires_in: 3600,
      expires_at: exp,
      refresh_token: randomUUID(),
      user: userObj(email),
    });
  }
  if (path === "/auth/v1/user") {
    const email = tokens.get((req.headers.authorization ?? "").replace(/^Bearer /, ""));
    return email ? send(res, 200, userObj(email)) : send(res, 401, { code: "bad_jwt" });
  }
  if (path === "/auth/v1/logout") {
    res.writeHead(204);
    return res.end();
  }

  // ---- storage
  const pub = path.match(/^\/storage\/v1\/object\/public\/product-images\/(.+)$/);
  if (pub && (req.method === "GET" || req.method === "HEAD")) {
    const f = files.get(decodeURIComponent(pub[1]));
    if (!f) return send(res, 404, { error: "not found" });
    res.writeHead(200, {
      "content-type": f.type,
      "content-length": f.data.length,
      "cache-control": "max-age=3600",
      ...CORS,
    });
    return res.end(req.method === "HEAD" ? undefined : f.data);
  }
  const up = path.match(/^\/storage\/v1\/object\/product-images\/(.+)$/);
  if (up && req.method === "POST") {
    if (!authed(req))
      return send(res, 403, {
        statusCode: "403",
        error: "Unauthorized",
        message: "new row violates row-level security policy",
      });
    let data = body,
      type = req.headers["content-type"];
    const boundary = type?.match(/boundary=(.+)$/)?.[1];
    if (boundary) {
      // multipart: take the part that carries a file content-type
      for (const part of body.toString("latin1").split(`--${boundary}`)) {
        const m = part.match(/content-type:\s*(image\/[a-z+]+)/i);
        if (!m) continue;
        const start = part.indexOf("\r\n\r\n") + 4;
        data = Buffer.from(part.slice(start, part.lastIndexOf("\r\n")), "latin1");
        type = m[1];
      }
    }
    files.set(decodeURIComponent(up[1]), { data, type });
    return send(res, 200, { Key: `product-images/${up[1]}`, Id: randomUUID() });
  }
  if (path === "/storage/v1/object/product-images" && req.method === "DELETE") {
    if (!authed(req)) return send(res, 403, { error: "Unauthorized" });
    const { prefixes } = json();
    prefixes.forEach((p) => files.delete(p));
    return send(
      res,
      200,
      prefixes.map((name) => ({ name })),
    );
  }

  // ---- rpc
  if (path.startsWith("/rest/v1/rpc/")) {
    const fn = path.split("/").pop();
    const args = json();
    if (fn === "is_admin") return send(res, 200, authed(req));
    if (fn === "login_attempts_remaining")
      return send(res, 200, Math.max(0, 5 - (attempts.get(args.p_key) ?? 0)));
    if (fn === "record_failed_login") {
      attempts.set(args.p_key, (attempts.get(args.p_key) ?? 0) + 1);
      return send(res, 200, null);
    }
    if (fn === "clear_failed_logins") {
      attempts.delete(args.p_key);
      return send(res, 200, null);
    }
    if (fn === "admin_reorder_categories") {
      if (!authed(req)) return send(res, 401, { code: "42501", message: "Not allowed" });
      args.p_ids.forEach((id, i) => {
        const c = db.categories.find((x) => x.id === id);
        if (c) c.sort_order = i + 1;
      });
      return send(res, 200, null);
    }
    if (fn === "admin_save_product") {
      if (!authed(req)) return send(res, 401, { code: "42501", message: "Not allowed" });
      const [status, data] = saveProduct(args);
      return send(res, status, data);
    }
    return send(res, 404, { message: `no rpc ${fn}` });
  }

  // ---- tables
  const table = path.replace("/rest/v1/", "");
  if (!db[table]) return send(res, 404, { message: `no table ${table}` });
  const writes = ["POST", "PATCH", "DELETE"].includes(req.method);
  if (writes && !authed(req))
    return send(res, 401, { code: "42501", message: "permission denied" });

  if (req.method === "POST") {
    const row = { id: randomUUID(), created_at: now(), updated_at: now(), ...json() };
    if (table === "categories") {
      if (db.categories.some((c) => c.name === row.name))
        return send(res, 409, { code: "23505", message: "duplicate" });
      row.slug = slugify(row.name);
    }
    db[table].push(row);
    return send(res, 201, (req.headers.accept ?? "").includes("vnd.pgrst.object") ? row : [row]);
  }

  let rows = applyFilters(db[table], url.searchParams);
  if (table === "products" && !authed(req)) rows = rows.filter((r) => r.is_published);
  if (table === "product_images" && !authed(req))
    rows = rows.filter((i) => db.products.find((p) => p.id === i.product_id)?.is_published);

  if (req.method === "PATCH") {
    const patch = json();
    if (
      table === "categories" &&
      patch.name &&
      db.categories.some((c) => c.name === patch.name && !rows.includes(c))
    ) {
      return send(res, 409, { code: "23505", message: "duplicate" });
    }
    rows.forEach((r) =>
      Object.assign(
        r,
        patch,
        { updated_at: now() },
        table === "categories" && patch.name ? { slug: slugify(patch.name) } : {},
      ),
    );
  }
  if (req.method === "DELETE") {
    const ids = new Set(rows.map((r) => r.id));
    db[table] = db[table].filter((r) => !ids.has(r.id));
    if (table === "products")
      db.product_images = db.product_images.filter((i) => !ids.has(i.product_id));
    if (table === "categories")
      db.products.forEach((p) => {
        if (ids.has(p.category_id)) p.category_id = null;
      });
  }

  let out = applyOrder(rows, url.searchParams).map((r) =>
    fixCategory(embed(table, r, authed(req))),
  );
  const total = out.length;
  const offset = Number(url.searchParams.get("offset") ?? 0);
  const limit = url.searchParams.get("limit");
  out = out.slice(offset, limit ? offset + Number(limit) : undefined);
  const range = { "content-range": `${offset}-${offset + Math.max(0, out.length - 1)}/${total}` };

  if ((req.headers.accept ?? "").includes("vnd.pgrst.object")) {
    if (out.length !== 1)
      return send(
        res,
        406,
        {
          code: "PGRST116",
          message: "JSON object requested, multiple (or no) rows returned",
          details: `The result contains ${out.length} rows`,
        },
        range,
      );
    return send(res, 200, out[0], range);
  }
  return send(res, 200, out, range);
}).listen(PORT, () => console.log(`mock supabase on ${BASE}`));
