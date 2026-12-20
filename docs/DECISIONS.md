# Decisions

Short notes on choices made where the brief left room. Newest at the bottom of each section.

## Phase 1 — Setup

- **Next.js 15.5 + React 19, Tailwind CSS v4, npm.** Tailwind v4 has no
  `tailwind.config.ts`; theme tokens are in `src/app/globals.css` (`@theme`).
- **shadcn/ui "base-nova" style** (the current shadcn default, built on Base UI
  rather than Radix). Its `cn()` helper comes from shadcn's own `cn` package.
- **Theme tokens:** `navy`, `navy-light`, `teal`, `teal-dark`, `subtle`, `ink`,
  `ink-muted`, plus shadcn's `primary` = navy and `ring` = teal. Light mode only.
- **Accessibility of teal:** `#14B8A6` on white is about 2.5:1 contrast, which fails
  WCAG AA for text. Teal is used for backgrounds/badges/accents with navy text;
  teal _text_ (links) uses `teal-dark` `#0F766E` (5.5:1).
- **Fonts:** Inter (body) + Poppins (headings) via `next/font`.
- **No service-role key.** Admin writes run through the logged-in admin's session
  and are authorised by RLS (`is_admin()`), plus a server-side `is_admin()` check in
  every server action. This removes the risk of leaking a key that bypasses RLS.
- **Two server Supabase clients:** a cookie-aware one (admin/auth) and a cookie-free
  anonymous one for public reads, so public pages stay statically cacheable (ISR).
- **Env vars are read lazily** (`src/lib/env.ts`) so the project builds before
  Supabase is configured.
- **View-only guard** (`scripts/check-no-commerce.ts`) runs as `prebuild`, so a
  Vercel deploy fails if commerce wording or payment code appears in `src/`. It
  scans all of `src/` (code and comments), which is stricter than "UI code" but simpler.
- **Security headers** (nosniff, referrer policy, frame options, permissions
  policy) set in `next.config.ts`.

## Phase 2 — Database

- **Three migrations:** `…01_schema.sql` (tables, triggers), `…02_rls.sql` (RLS,
  `is_admin()`, grants), `…03_storage.sql` (bucket + storage policies).
- **Slugs are made by the database** (trigger), not the app, so they are always
  unique (`steel-almirah`, `steel-almirah-2`, …). **The slug follows the name:**
  renaming a product changes its URL. The app will revalidate old and new URLs.
  Names with no Latin letters (e.g. Hindi only) fall back to `item`, `item-2`, …
- **Text cleaning in the database too:** a trigger trims, strips HTML tags and
  collapses spaces in names/short descriptions/SKU; empty SKU becomes `NULL` so the
  "unique if present" rule works. The app will also sanitise (Zod) before saving.
- **`availability` is a Postgres enum** (`in_stock`, `out_of_stock`, `not_specified`).
- **`site_settings` is a single row** enforced by `id boolean primary key check (id)`.
  Admins can update it but not insert/delete. It ships with placeholder text marked
  `TODO(owner)`.
- **Extra limits not in the brief:** category name ≤ 80 chars, full description ≤
  10,000 chars, SKU ≤ 60 chars.
- **Defence in depth:** besides RLS, `anon` has INSERT/UPDATE/DELETE revoked on
  every table, and nobody but the service role (Supabase dashboard) can write
  `admin_users`.
- **Storage:** bucket `product-images` is public (files load by URL) with a 5 MB
  limit and only JPEG/PNG/WebP allowed, enforced by Supabase itself. There is no
  public SELECT policy on `storage.objects`, so visitors can view files by URL but
  cannot list the bucket. Only admins can upload, replace or delete. Logo uses the
  same bucket under `site/`.
- **Seed images** are SVG placeholders in `public/sample/` (relative URLs, no
  `storage_path`). Seed is for local testing only; never run it in production.
- **Types are hand-written** in `src/lib/supabase/database.types.ts` in the exact
  `supabase gen types` format, because generating needs Docker or a live project.
  Run `npm run db:types` once the project exists to regenerate.
- **Database tests without Docker:** `npm run test:db` runs every migration + seed
  in PGlite (Postgres in WebAssembly) with small stand-ins for Supabase's roles,
  `auth.uid()` and `storage.objects` (`supabase/tests/supabase-stubs.sql`), then
  checks RLS as visitor / logged-in non-admin / admin. Final proof against the real
  Supabase project is in the Phase 7 checklist.
- **Local auth config** (`supabase/config.jsonc`): public sign-ups disabled,
  minimum password length 10. The same must be set in the hosted dashboard
  (documented in SETUP.md in Phase 8).

## Phase 3 — Public site

- **Caching approach (see also section 5 of the brief):**
  - Public data is read with a cookie-free anonymous Supabase client whose `fetch`
    goes through Next's data cache with tags (`products`, `categories`,
    `settings`) and `revalidate: 60`.
  - Admin actions (Phase 5/6) will call `revalidateTag()` + `revalidatePath()` so
    changes show **immediately**; the 60-second revalidate is only a safety net.
  - Home, About and Contact are static (ISR, 60s). Product pages are built on first
    visit and cached (`generateStaticParams` returns `[]`). `/products` renders per
    request (it depends on search params) but its queries hit the same tagged cache.
- **No route-level `loading.tsx` on public pages.** A `loading.tsx` makes Next
  start streaming before `notFound()` runs, so missing products returned HTTP 200
  instead of 404. Instead, the catalogue results sit in a `<Suspense>` keyed by the
  query, which shows a skeleton grid while searching/filtering.
- **Pagination** is numbered Previous/Next links (24 per page), not "Load more":
  works without JavaScript and every page has its own URL.
- **Search** covers name, SKU, short and full description (case-insensitive).
  Input is cleaned to letters/numbers/spaces and `-./&` (max 80 chars) before it
  reaches the PostgREST filter, and wrapped in quotes.
- **Unknown category slug** in the URL shows "Category not found" rather than all
  products.
- **Search/sort/paged catalogue URLs are `noindex, follow`**; the main catalogue and
  each category have canonical URLs and are in the sitemap.
- **Product structured data** (JSON-LD `Product`) is included for Google. It uses a
  schema.org `Offer` purely to describe the displayed price and stock; it adds no
  ordering ability.
- **Map embed**: only Google Maps embed URLs are allowed (`safeMapEmbedUrl`). The
  owner can paste either the URL or the whole `<iframe>` code from Google Maps.
- **Site settings fail soft**: if settings can't load, the site uses defaults rather
  than showing an error page (header/footer depend on them). Product/category load
  errors show the friendly error page with a "Try again" button.
- **Header without a logo** shows a "TE" monogram + business name (text logo).
  TODO(owner): supply a logo.
- **Grid**: 1 column on phones, 2 from 640px, 3 from 768px, 4 from 1280px
  (catalogue keeps its sidebar from 1024px).

## Phase 4 — Admin auth

- **Three gates, never trusting the client:**
  1. `src/middleware.ts` (all `/admin/*` except `/admin/login`): verifies the session
     with Supabase Auth (`getUser`) and calls `is_admin()`. Non-admins are signed
     out and sent to the login page.
  2. The protected admin layout (`src/app/admin/(dashboard)/layout.tsx`) calls
     `requireAdmin()` again on the server, so a middleware bypass still fails.
  3. Every server action will call `assertAdmin()` (Phase 5+), and RLS enforces
     `is_admin()` in the database regardless.
- **Login runs as a server action** (`src/actions/auth.ts`) so the rate limit and
  `is_admin()` check happen on the server before the user reaches the dashboard.
- **Rate limiting** is stored in Postgres (`login_attempts`, migration 4) because
  in-memory counters don't survive across Vercel serverless instances. Key =
  SHA-256 of (client IP + email). 5 failed attempts per 15 minutes, then blocked
  until the window passes. The table is reachable only through SECURITY DEFINER
  functions; anonymous users can check/record but not clear attempts.
- **Error messages:** wrong email and wrong password both say "Wrong email or
  password". A correct password for a non-admin account says the account has no
  access (they already proved they know the password) and counts as a failed
  attempt.
- **Forgotten password:** no self-service reset page (the brief has no sign-up and
  the owner is non-technical); the developer resets it from the Supabase
  dashboard. Documented in SETUP.md / ADMIN_GUIDE.md (Phase 8).
- **Safe redirects:** `?next=` only accepts paths under `/admin` (blocks `//evil`).
- **Admin pages** are `force-dynamic` and `noindex`, and responses carry
  `Cache-Control: private, no-store`.
- **Bigger controls:** shadcn's default button/input heights (32px) were raised to
  44px+ for touch and for a non-technical owner.
- **Supabase grants gotcha (caught by `npm run test:db`):** Supabase grants EXECUTE
  on new functions to `anon` _directly_, so `revoke … from public` is not enough —
  functions that anon must not call are revoked `from public, anon`.

## Phase 5 — Admin product management

- **One transactional save** (`admin_save_product`, migration 5): the product row and
  its ordered photo list are written together, so a failed save never leaves photos
  half-updated. It runs with the admin's rights (RLS applies) and also checks
  `is_admin()`. It returns the old + new slug (to refresh both URLs) and the storage
  paths of removed/replaced photos, which the server action then deletes.
- **Photos upload directly from the browser to Supabase Storage** as the logged-in
  admin (Storage policies allow admins only), after compression in the browser
  (`browser-image-compression`: max 1600px, ~300 KB, WebP; JPEG fallback for browsers
  that can't encode WebP, e.g. older Safari). Only JPG/PNG/WebP up to 5 MB are
  accepted before compression. Files are named `products/<random-uuid>.webp`.
- **The server never trusts photo URLs from the browser:** a photo must either
  already belong to that product, or be a file in our bucket whose URL matches its
  storage path (`isOwnBucketFile`).
- **Unsaved uploads:** if the owner removes or replaces a photo that was uploaded in
  the same editing session, the file is deleted straight away (only if no product
  uses it). If the owner uploads photos and then abandons the form without saving,
  those files stay in storage as orphans; they are harmless (a few hundred KB each)
  and can be cleaned up later from the Supabase dashboard. A scheduled cleanup was
  judged not worth the complexity for now.
- **Max 12 photos per product.**
- **Price input** accepts `1,25,000`, `₹ 899.50` or `2450` (commas/₹/spaces are
  stripped); up to 2 decimals. Inputs always show paise to 2 places (899.50).
- **New products default to "Show on website" = on**, since the owner usually adds a
  product to show it. "Featured" defaults to off.
- **Drag to reorder** uses dnd-kit (mouse, touch with a short press, and keyboard).
  "Make main" offers a one-tap alternative.
- **Delete dialog** has a "Hide instead" button next to "Delete" (only when the
  product is published), turning the brief's tip into a one-click action.
- **Preview** (`/admin/preview/[id]`) shows the last _saved_ version, using the same
  `ProductDetail` component as the public page, with a banner saying whether visitors
  can see it.
- **Unsaved-changes warning** when leaving the product form with edits.
- **Admin list** shows 50 products per page, newest-edited first, with search by
  name/SKU and filters for category (incl. "Uncategorised") and status.
- **Browser tests** (`e2e/`): a small in-memory Supabase stand-in plus a Chrome-driven
  test of every product flow. To be wired into npm scripts in Phase 7.

## Phase 6 — Categories, settings, export

- **Category order** is saved in one transaction by `admin_reorder_categories`
  (migration 6). Order changes save immediately (no separate Save button), with
  drag-and-drop everywhere and up/down arrows on tablets/desktop.
- **Category rename changes its slug** (the database trigger keeps slugs in step with
  names), so old `?category=` links show "Category not found" with a link to all
  products. Acceptable for a small catalogue; noted here in case of shared links.
- **Deleting a category** warns "X products will become uncategorised" (count
  includes hidden products) and never deletes products (`ON DELETE SET NULL`).
- **Settings form**: every `site_settings` field, with a show/hide switch next to each
  contact detail. Text is sanitised (HTML stripped) on the server.
- **Google Map**: the owner can paste the whole `<iframe>` code from Google Maps; only
  the Google embed URL is stored. Anything else is rejected with instructions.
- **Logo and share image** upload to `site/<uuid>.webp` in the same bucket, compressed
  like product photos. Replaced/removed files are deleted from storage on save;
  unsaved uploads that are replaced or removed are deleted immediately.
- **Export** (`/admin/export/csv` and `/json`, admin-only route handlers):
  - All products, published and hidden, read in batches of 1,000.
  - CSV has a UTF-8 BOM so Excel shows ₹ and Hindi text correctly, uses
    plain-language column names, and neutralises cells starting with `= + - @`
    (CSV/formula injection).
  - JSON is a fuller backup: products, categories and site settings.
  - Image _files_ are not included (only their URLs); see BACKUP.md (Phase 8) for
    downloading the files themselves.

## Phase 7 — Polish & checks

- **Browser tests** run with `npm run test:e2e` (or `-- auth|products|settings|responsive`).
  They build the real app against an in-memory Supabase stand-in (`e2e/mock-supabase.mjs`)
  and drive Chrome, so no Supabase project or Docker is needed. Builds go to
  `.next-e2e*` folders so they never touch your normal `.next` build.
- **Responsive check** (`e2e/responsive.mjs`) visits every public page and the main admin
  pages at 360, 768 and 1280 px and fails on: sideways scrolling, tap targets under 44 px,
  images without alt text, or body text under 16 px. It found and we fixed several small
  tap targets (contact links, clear-search button, category link, admin logo, Rename).
- **Lighthouse (mobile)** against a production build with sample data:
  performance 92–97, accessibility 100, best practices 100, SEO 100 on home, catalogue,
  product, contact and about. Real photos and a real Supabase region will change the
  performance numbers somewhat; re-check after launch.
  - Metadata is always rendered in `<head>` (`htmlLimitedBots: /.*/` in `next.config.ts`).
    Next 15 otherwise streams it into `<body>` for normal browsers on dynamic pages.
  - Search/sort placeholder and results skeleton have the same size as the real
    content, so the catalogue doesn't jump while loading (layout shift 0).
  - The first product photo on home and the first row in the catalogue load eagerly.
- **Error pages**: a branded 404 (real HTTP 404 status), an error boundary for public
  pages and for the admin, and `global-error.tsx` as a last resort if the root layout fails.
- **CI** (`.github/workflows/ci.yml`) runs on every push and pull request: formatting,
  lint, typecheck, the view-only (no-commerce) check, database security tests, and the
  browser tests, which include a full production build. CI needs no secrets.
- **The production build needs a reachable Supabase.** Pages are pre-rendered at build
  time, and we let that fail loudly instead of publishing an empty catalogue. (CI builds
  against the mock.)
- **Secrets**: the service-role key is not used anywhere. Only `NEXT_PUBLIC_SUPABASE_URL`
  and `NEXT_PUBLIC_SUPABASE_ANON_KEY` reach the browser, verified by searching the
  built browser bundles.

## Phase 8 — Docs & handover

- **Handover docs**: `docs/SETUP.md` (Supabase, Vercel, domain, live security check),
  `docs/ADMIN_GUIDE.md` (plain language, for the owner), `docs/BACKUP.md`, and `README.md`.
- **Admins are created by hand** (Supabase dashboard user + one SQL line adding them to
  `admin_users`). With one or two admins, an invite screen isn't worth the extra attack
  surface. There is no "forgot password" flow. A password is reset by re-creating the
  user (SETUP.md step 4), because Supabase's recovery email would need a page this
  site doesn't have.
- **Photo backup**: `npm run backup:images -- <export.json>` downloads every photo listed in
  a JSON export, keeping the storage paths, so the folder can be uploaded back unchanged.
  It needs no keys (the bucket is public) and skips files it already has.
- **Restore** uses a `supabase db dump --data-only` copy plus the photo folder (BACKUP.md).
  There is no JSON importer. For a small catalogue, re-entering via the admin is simpler,
  and the JSON fields match the database columns if one is ever needed.
- **`npm run db:types`** now runs the Supabase CLI through `npx`, so no global install is
  needed.
- **Acceptance checks**: a `public` browser suite was added, covering browsing without
  login, card contents, search, filter, sort, the product page, enquiry-only contact, and
  no commerce wording or login links on public pages.

## After handover

- **Demo mode** (`npm run dev:demo`, `scripts/dev-demo.mjs`) runs `next dev` against the
  in-memory Supabase stand-in from the browser tests. It has sample products and a test
  admin (`admin@test.in` / `correct-horse-1`), and nothing is saved. It builds into
  `.next-demo` so demo data never mixes with a real dev cache, and it picks the next free
  port if 3000 is taken. The fake database is test-only and never part of the deployed site.
- **"Not connected" warning**: in development, public pages show a yellow banner when
  `.env.local` is missing, instead of silently showing an empty catalogue. Production is
  unchanged.

## Preview mode (shareable link without a database)

- **Why:** the owner needed a live link to see the site before any database was set up.
- **How:** `NEXT_PUBLIC_DEMO_MODE=1` (set by `npm run dev:demo` / `build:demo`, and used by
  Vercel through `vercel.json`) gives every Supabase client a `fetch` that answers from
  `src/lib/demo/backend.ts`. That's an in-process stand-in serving the sample data in
  `src/lib/demo/data.ts`. All queries, pages and admin screens run unchanged. Nothing leaves
  the server, so builds need no network.
- **Saving is off:** on Vercel each serverless function has its own memory, so in-memory edits
  would appear and vanish at random. Instead, every save action checks preview mode after
  validation and returns a plain "this is a preview, changes aren't saved" message. Picked
  photos are still checked and shrunk, then shown from the device (`blob:` link) instead of
  being uploaded.
- **Login** is a single demo account (`demo@example.com` / `preview2026`), shown and
  pre-filled on the login page. Its token is stateless, so the edge middleware and every
  function instance accept it.
- **Sample photos** are 18 real product photos from Wikimedia Commons (CC0, public domain,
  CC BY or CC BY-SA), resized and stored in `public/demo/products/`. Attribution is on
  `/credits`, linked from the footer in preview mode only. Unsplash blocks automated access,
  and Openverse had too few public-domain product photos.
- **Kept out of search engines:** robots.txt disallows everything and pages are `noindex` in
  preview mode, because the prices are samples under a real business name.
- **Going live:** remove `buildCommand` from `vercel.json` and set the Supabase environment
  variables. With the flag off, the demo code is never called (only a small inactive module
  is bundled).
- **`scripts/dev-demo.mjs`** (the earlier mock-based demo) was replaced by
  `scripts/with-demo.mjs`.
