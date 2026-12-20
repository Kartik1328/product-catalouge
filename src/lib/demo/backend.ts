/**
 * PREVIEW MODE backend. It answers the Supabase requests the app makes (database reads, admin
 * login) from the built-in sample data, with no database or network. Saving is turned off;
 * the server actions show a "preview" message before any write gets here.
 *
 * Uses only Web APIs, so it also runs in middleware (edge). Logins are stateless signed-looking
 * tokens, so any server instance can check them.
 *
 * Not a general PostgREST implementation. It supports what this app's queries use.
 */
import {
  DEMO_CATEGORIES,
  DEMO_IMAGES,
  DEMO_LOGIN,
  DEMO_PRODUCTS,
  DEMO_SETTINGS,
} from "@/lib/demo/data";

type Row = Record<string, unknown>;

const DEMO_USER_ID = "d0000000-0000-4000-8000-00000000a001";
const READ_ONLY = { code: "DEMO_READ_ONLY", message: "Saving is turned off in the preview" };
const MAX_ATTEMPTS = 5;
const attempts = new Map<string, number>();

// ---------- helpers ----------

function json(status: number, data?: unknown, headers: Record<string, string> = {}): Response {
  return new Response(data === undefined ? null : JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

function b64url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(value: string): string {
  const bin = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

function demoUser() {
  return {
    id: DEMO_USER_ID,
    aud: "authenticated",
    role: "authenticated",
    email: DEMO_LOGIN.email,
    app_metadata: { provider: "email" },
    user_metadata: {},
    created_at: "2026-12-01T09:00:00.000Z",
  };
}

function session() {
  const expiresIn = 7 * 24 * 3600;
  const exp = Math.floor(Date.now() / 1000) + expiresIn;
  const payload = {
    sub: DEMO_USER_ID,
    email: DEMO_LOGIN.email,
    exp,
    aud: "authenticated",
    role: "authenticated",
  };
  return {
    access_token: `${b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }))}.${b64url(JSON.stringify(payload))}.demo`,
    token_type: "bearer",
    expires_in: expiresIn,
    expires_at: exp,
    refresh_token: `demo-refresh.${b64url(DEMO_LOGIN.email)}`,
    user: demoUser(),
  };
}

/** True when the request carries a valid (unexpired) demo admin token. */
function isAdmin(req: Request): boolean {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  const part = token.split(".")[1];
  if (!part) return false;
  try {
    const claims = JSON.parse(fromB64url(part)) as { email?: string; exp?: number };
    return claims.email === DEMO_LOGIN.email && (claims.exp ?? 0) > Date.now() / 1000;
  } catch {
    return false;
  }
}

async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const text = await req.text();
    return text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

// ---------- tables ----------

function tableRows(table: string): Row[] | null {
  switch (table) {
    case "categories":
      return DEMO_CATEGORIES;
    case "products":
      return DEMO_PRODUCTS;
    case "product_images":
      return DEMO_IMAGES;
    case "site_settings":
      return [DEMO_SETTINGS];
    case "admin_users":
      return [];
    default:
      return null;
  }
}

function embed(table: string, row: Row, admin: boolean): Row {
  if (table === "products") {
    const category = DEMO_CATEGORIES.find((c) => c.id === row.category_id);
    return {
      ...row,
      images: DEMO_IMAGES.filter((i) => i.product_id === row.id),
      category: category ? { id: category.id, name: category.name, slug: category.slug } : null,
    };
  }
  if (table === "categories") {
    const count = DEMO_PRODUCTS.filter(
      (p) => p.category_id === row.id && (admin || p.is_published),
    ).length;
    return { ...row, products: [{ count }] };
  }
  return row;
}

const SKIP_PARAMS = new Set(["select", "order", "limit", "offset", "or", "columns"]);

function applyFilters(rows: Row[], params: URLSearchParams): Row[] {
  let out = rows;
  for (const [key, value] of params) {
    if (SKIP_PARAMS.has(key)) continue;
    if (value.startsWith("eq.")) out = out.filter((r) => String(r[key]) === value.slice(3));
    else if (value.startsWith("neq.")) out = out.filter((r) => String(r[key]) !== value.slice(4));
    else if (value === "is.null") out = out.filter((r) => r[key] === null);
    else if (value === "not.is.null") out = out.filter((r) => r[key] !== null);
    else if (value.startsWith("in.(")) {
      const set = value
        .slice(4, -1)
        .split(",")
        .map((s) => s.replace(/^"|"$/g, ""));
      out = out.filter((r) => set.includes(String(r[key])));
    }
  }
  // Text search: or=(name.ilike."%q%",sku.ilike."%q%",…) → case-insensitive contains.
  const q = params
    .get("or")
    ?.match(/%([^%]+)%/)?.[1]
    ?.toLowerCase();
  if (q) {
    out = out.filter((r) =>
      ["name", "sku", "short_description", "description"].some((f) => {
        const v = r[f];
        return typeof v === "string" && v.toLowerCase().includes(q);
      }),
    );
  }
  return out;
}

function compare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  return (a as string | number) < (b as string | number) ? -1 : 1;
}

function applyOrder(rows: Row[], params: URLSearchParams): Row[] {
  const terms = (params.get("order") ?? "")
    .split(",")
    .filter(Boolean)
    .map((t) => {
      const [col, dir] = t.split(".");
      return { col, desc: dir === "desc" };
    });
  if (terms.length === 0) return rows;
  return [...rows].sort((a, b) => {
    for (const { col, desc } of terms) {
      const c = compare(a[col], b[col]);
      if (c !== 0) return desc ? -c : c;
    }
    return 0;
  });
}

function readTable(req: Request, table: string, params: URLSearchParams): Response {
  const source = tableRows(table);
  if (!source) return json(404, { code: "42P01", message: `No table ${table}` });
  const admin = isAdmin(req);

  let rows = applyFilters(source, params);
  if (table === "admin_users") rows = admin ? [{ user_id: DEMO_USER_ID }] : [];
  if (!admin && table === "products") rows = rows.filter((r) => r.is_published === true);
  if (!admin && table === "product_images") {
    rows = rows.filter((i) => DEMO_PRODUCTS.find((p) => p.id === i.product_id)?.is_published);
  }

  const ordered = applyOrder(rows, params).map((r) => embed(table, r, admin));
  const total = ordered.length;
  const offset = Number(params.get("offset") ?? 0);
  const limit = params.get("limit");
  const page = ordered.slice(offset, limit ? offset + Number(limit) : undefined);
  const range = {
    "content-range": `${page.length ? `${offset}-${offset + page.length - 1}` : "*"}/${total}`,
  };

  if (req.method === "HEAD") return new Response(null, { status: 200, headers: range });
  if ((req.headers.get("accept") ?? "").includes("vnd.pgrst.object")) {
    if (page.length !== 1) {
      return json(
        406,
        {
          code: "PGRST116",
          message: "JSON object requested, multiple (or no) rows returned",
          details: `The result contains ${page.length} rows`,
          hint: null,
        },
        range,
      );
    }
    return json(200, page[0], range);
  }
  return json(200, page, range);
}

// ---------- entry point ----------

export async function handleDemoRequest(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*?(?=\/(auth|rest|storage)\/v1\/)/, "");

  // Auth
  if (path === "/auth/v1/token") {
    const body = await readJson(req);
    if (url.searchParams.get("grant_type") === "refresh_token") {
      const ok = body.refresh_token === `demo-refresh.${b64url(DEMO_LOGIN.email)}`;
      return ok
        ? json(200, session())
        : json(400, { code: "refresh_token_not_found", msg: "Invalid Refresh Token" });
    }
    const email = String(body.email ?? "").toLowerCase();
    if (email !== DEMO_LOGIN.email || body.password !== DEMO_LOGIN.password) {
      return json(400, { code: "invalid_credentials", msg: "Invalid login credentials" });
    }
    return json(200, session());
  }
  if (path === "/auth/v1/user") {
    return isAdmin(req)
      ? json(200, demoUser())
      : json(401, { code: "bad_jwt", msg: "invalid JWT" });
  }
  if (path === "/auth/v1/logout") return new Response(null, { status: 204 });

  // Functions (RPC)
  if (path.startsWith("/rest/v1/rpc/")) {
    const fn = path.slice("/rest/v1/rpc/".length);
    const args = await readJson(req);
    const key = String(args.p_key ?? "");
    switch (fn) {
      case "is_admin":
        return json(200, isAdmin(req));
      case "login_attempts_remaining":
        return json(200, Math.max(0, MAX_ATTEMPTS - (attempts.get(key) ?? 0)));
      case "record_failed_login":
        attempts.set(key, (attempts.get(key) ?? 0) + 1);
        return json(200, null);
      case "clear_failed_logins":
        attempts.delete(key);
        return json(200, null);
      default:
        return json(403, READ_ONLY);
    }
  }

  // Tables
  if (path.startsWith("/rest/v1/")) {
    if (req.method !== "GET" && req.method !== "HEAD") return json(403, READ_ONLY);
    return readTable(req, path.slice("/rest/v1/".length), url.searchParams);
  }

  // Storage: no uploads in the preview (sample photos are static files).
  if (path.startsWith("/storage/v1/")) {
    return req.method === "GET" || req.method === "HEAD"
      ? json(404, { error: "not_found", message: "Object not found" })
      : json(403, { statusCode: "403", error: "Forbidden", message: READ_ONLY.message });
  }

  return json(404, { message: "Not found" });
}

/** A fetch() for supabase-js that answers from the preview backend instead of the network. */
export function demoFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return handleDemoRequest(new Request(input, init));
}
