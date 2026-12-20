# Build Prompt — Thakur Enterprises Online Product Catalogue

> Paste this into Claude Code from the root of the cloned repo (or save it as `docs/BUILD_PROMPT.md` and tell Claude Code: "Read docs/BUILD_PROMPT.md and build it phase by phase").

---

## 0. Your role and how to work

You are building a **production-ready, view-only product catalogue website** for a small business, **Thakur Enterprises**, plus a **secure admin dashboard** where the owner manages products.

Work rules:

1. First, inspect the current repo (it may be empty or have a starter). Tell me what you found before writing code.
2. Build in the **phases listed in section 9**. After each phase: run `lint`, `typecheck` and `build`, fix errors, then stop and give me a short summary + what I need to do (env vars, Supabase setup, etc.).
3. Use TypeScript strictly (no `any`). Keep components small and readable.
4. Never hard-code catalogue data in pages. Everything comes from the database.
5. Never commit secrets. Use `.env.local` and provide `.env.example`.
6. If something in this brief is unclear, pick the simplest sensible option and note it in `docs/DECISIONS.md`.

---

## 1. The hard rule: VIEW-ONLY (do not break this)

The public site is a **showroom**. Visitors only browse products and prices.

**Never build any of these**, not even disabled/hidden:

- Add to Cart, Buy Now, Order Now buttons
- Cart, checkout flow, customer order form
- Payment gateway, UPI, Razorpay/Stripe, any payment code
- Customer sign-up/login, order tracking
- WhatsApp "order" button

Contact page is **enquiry-only** (shows phone/email/address/map). No order form.

Add a test or a grep check in CI (`scripts/check-no-commerce.ts`) that fails the build if words like `cart`, `checkout`, `razorpay`, `stripe`, `add to cart`, `buy now` appear in `src/` UI code.

---

## 2. Tech stack (use this)

| Layer             | Choice                                                                                                         | Why                                       |
| ----------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Framework         | **Next.js 15 (App Router) + TypeScript**                                                                       | SSR/ISR for SEO, server actions for admin |
| Styling           | **Tailwind CSS** + **shadcn/ui**                                                                               | Fast, clean, consistent                   |
| Database          | **Supabase Postgres**                                                                                          | Free tier, managed, backups               |
| Auth (admin only) | **Supabase Auth** (email + password)                                                                           | No credentials in code                    |
| Image storage     | **Supabase Storage** (public bucket `product-images`)                                                          | DB stores image URLs                      |
| Validation        | **Zod** (shared schemas client + server)                                                                       |                                           |
| Forms             | **react-hook-form** + Zod resolver                                                                             |                                           |
| Hosting           | **Vercel** (HTTPS by default)                                                                                  |                                           |
| Images            | `next/image` + client-side compression before upload (`browser-image-compression`, max ~1600px, ~300 KB, WebP) | Fast mobile loads                         |

Use the `@supabase/ssr` package for server-side auth in Next.js.

---

## 3. Database schema

Create SQL migrations in `supabase/migrations/`.

### `categories`

| column                  | type        | notes                       |
| ----------------------- | ----------- | --------------------------- |
| id                      | uuid PK     | default `gen_random_uuid()` |
| name                    | text        | required, unique            |
| slug                    | text        | unique, auto from name      |
| sort_order              | int         | default 0                   |
| created_at / updated_at | timestamptz |                             |

### `products`

| column                  | type                 | notes                                                       |
| ----------------------- | -------------------- | ----------------------------------------------------------- |
| id                      | uuid PK              |                                                             |
| name                    | text                 | **required**, trimmed, 2–120 chars                          |
| slug                    | text                 | unique, auto from name                                      |
| price                   | numeric(12,2)        | **required**, `CHECK (price >= 0)`                          |
| short_description       | text                 | optional, max 300 chars                                     |
| description             | text                 | optional, longer details                                    |
| category_id             | uuid FK → categories | nullable, `ON DELETE SET NULL`                              |
| sku                     | text                 | optional, unique if present                                 |
| availability            | text                 | enum: `in_stock`, `out_of_stock`, `not_specified` (default) |
| is_published            | boolean              | default `false`                                             |
| is_featured             | boolean              | default `false`                                             |
| created_at / updated_at | timestamptz          | `updated_at` via trigger                                    |

### `product_images`

| column       | type               | notes                 |
| ------------ | ------------------ | --------------------- |
| id           | uuid PK            |                       |
| product_id   | uuid FK → products | `ON DELETE CASCADE`   |
| url          | text               | public URL            |
| storage_path | text               | for deleting the file |
| sort_order   | int                | 0 = main photo        |

### `site_settings` (single row)

business_name, tagline, welcome_message, about_text, logo_url, phone, email, address, map_embed_url, show_phone, show_email, show_address, show_map, seo_title, seo_description, share_image_url.

### `admin_users`

| column     | type                 |
| ---------- | -------------------- |
| user_id    | uuid PK → auth.users |
| created_at | timestamptz          |

### Row Level Security (must be enabled on every table)

- **Public (anon):** `SELECT` only on `products WHERE is_published = true`, their images, all categories, site_settings.
- **Admins:** full access, checked with a helper SQL function `is_admin()` that looks up `admin_users` by `auth.uid()`.
- Storage bucket `product-images`: public read; insert/update/delete only if `is_admin()`.

Include a `supabase/seed.sql` with 3 categories and ~8 sample products (clearly sample data) for local testing.

---

## 4. Public website (no login needed)

Mobile-first. Every page has loading, empty and error states with friendly messages.

**Header:** "Thakur Enterprises" logo/name (prominent), nav: Home, Catalogue, About, Contact. Mobile hamburger menu.
**Footer:** business name, contact details (only if owner enabled them), © year.

1. **Home `/`** — hero with business name + welcome message + big "Browse Catalogue" button; featured products grid (`is_featured && is_published`); category tiles linking to filtered catalogue.
2. **All Products `/products`** — responsive grid (1 col phone, 2 small tablet, 3 tablet, 4 desktop).
   - Card: image (fixed **4:3 ratio**, `object-cover`), name (max 2 lines), **₹ price** clearly visible, short description (max 2 lines), availability badge if set.
   - **Search** by name / SKU / description (debounced, synced to URL `?q=`).
   - **Category filter** (chips on mobile, sidebar on desktop, synced to URL `?category=`).
   - Sort: newest, price low→high, price high→low, name A–Z.
   - Pagination or "Load more" (24 per page).
   - Empty state: "No products found. Try a different search."
3. **Product Details `/products/[slug]`** — image gallery (swipeable on mobile, thumbnails on desktop), name, ₹ price, availability label, SKU (if any), category, full description. "Have a question? Contact us" link → Contact page. **No buy/order button.** 404 for unpublished or missing products.
4. **About `/about`** — about text from settings + contact/location if enabled.
5. **Contact `/contact`** — phone (tap-to-call `tel:`), email (`mailto:`), address, map embed — **each shown only if the owner filled it AND enabled it**. Line saying "This page is for enquiries only."

**Price format:** Indian format with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })` → ₹1,25,000.00 (drop `.00` for whole numbers).

**SEO:** per-page `generateMetadata` (title, description, Open Graph image = main product image), `sitemap.xml`, `robots.txt` (disallow `/admin`).

---

## 5. Auto-update requirement (important)

When admin saves anything, the public site must show it **within seconds**, never stale prices.

- Public pages use server components fetching from Supabase.
- After every admin create/update/delete/publish/feature action, call `revalidatePath()` for: `/`, `/products`, `/products/[slug]` (old and new slug), and `revalidateTag('products')`.
- Also set a safety net: `export const revalidate = 60` on public pages.
- Write a short note in `docs/DECISIONS.md` explaining the caching approach.

---

## 6. Admin dashboard `/admin` (most important part)

Owner is **non-technical**. Make it simple, big buttons, clear labels, confirm destructive actions, success/error toasts in plain language ("Product saved", "Price updated").

**Security**

- `/admin/login` — email + password via Supabase Auth. No sign-up page.
- `middleware.ts` protects all `/admin/*` routes; also check `is_admin()` on the server in every server action (don't trust the client).
- Admin accounts are created by me (developer) in Supabase dashboard, then added to `admin_users`. Document the steps.
- Rate-limit login attempts (basic) and show generic error "Wrong email or password".
- Logout button always visible.
- Sanitize all text inputs (trim, strip HTML). Validate with Zod on server.
- Image uploads: only `jpg/png/webp`, max 5 MB before compression.

**Pages**

1. **Dashboard `/admin`** — counts: total, published, hidden, featured, categories. Quick buttons: "Add product", "Manage categories".
2. **Products list `/admin/products`** — table on desktop / cards on mobile: thumbnail, name, price, category, status (Published/Hidden), featured star. Search + filter by category/status.
   - Inline quick actions: **Edit price** (small inline input + Save), **Publish/Hide toggle**, **Feature toggle**, Edit, Delete.
3. **Add / Edit product `/admin/products/new`, `/admin/products/[id]`**
   - Fields: photos (multi-upload, drag to reorder, first = main, remove/replace), name*, price* (₹, non-negative), short description, full description, category (dropdown + "add new"), SKU, availability, published toggle, featured toggle.
   - Required: name, price, at least one photo.
   - **Preview** button → opens the product page as visitors would see it (works for unpublished products, admin-only route `/admin/preview/[id]`).
   - Replacing an image deletes the old file from storage.
4. **Delete** — confirmation dialog: "Delete _Product Name_? This cannot be undone. Tip: use Hide instead to remove it temporarily." Deletes images from storage too.
5. **Categories `/admin/categories`** — add, rename, delete (warn: "X products will become uncategorised"), reorder.
6. **Site settings `/admin/settings`** — edit all `site_settings` fields, upload logo, toggles to show/hide phone/email/address/map.
7. **Export / backup `/admin/export`** — download all products as **CSV** and **JSON** (include image URLs).

---

## 7. Design direction

- Clean, premium, professional. Lots of white space, no clutter.
- Palette (Tailwind theme tokens):
  - Navy (primary): `#0F1E3D`
  - Navy light: `#1E3A6E`
  - White / background: `#FFFFFF`, subtle bg `#F7F9FC`
  - Teal accent: `#14B8A6` (use sparingly: buttons, links, badges)
  - Text: `#0F172A`, muted `#64748B`
- Font: **Inter** (body) + **Poppins** or **Playfair Display** for headings (via `next/font`).
- Tap targets ≥ 44px. Readable font sizes on mobile (≥ 16px body).
- Skeleton loaders for grids. Accessible: alt text on images, focus states, colour contrast AA.
- Admin can look plainer but tidy (shadcn defaults with navy/teal theme).

---

## 8. Project structure (suggested)

```
src/
  app/
    (public)/            # home, products, about, contact
    admin/               # login, dashboard, products, categories, settings, export, preview
    sitemap.ts, robots.ts
  components/
    public/  admin/  ui/  # ui = shadcn
  lib/
    supabase/ (server.ts, client.ts, middleware.ts)
    validations/ (zod schemas)
    format.ts (price formatting)
    queries/ (public data fetchers)
  actions/               # server actions for admin
supabase/
  migrations/  seed.sql
docs/
  DECISIONS.md  ADMIN_GUIDE.md  SETUP.md  BACKUP.md
scripts/check-no-commerce.ts
.env.example
```

---

## 9. Build phases (stop after each one)

1. **Setup** — Next.js + TS + Tailwind + shadcn + ESLint/Prettier, theme colours, fonts, `.env.example`, Supabase client helpers.
2. **Database** — migrations, RLS policies, storage bucket policies, seed data, generated TypeScript types.
3. **Public site** — layout, home, catalogue (search/filter/sort), product details, about, contact, all states, SEO.
4. **Admin auth** — login, middleware, `is_admin()` checks, logout.
5. **Admin product management** — list, add/edit with image upload + compression, inline price edit, publish/hide, feature, delete, preview, revalidation.
6. **Admin categories, settings, export.**
7. **Polish & checks** — responsive testing at 360px / 768px / 1280px, Lighthouse (aim 90+ performance & SEO on mobile), no-commerce check, error boundaries, 404 page.
8. **Docs & handover** — see section 11.

---

## 10. Acceptance checklist (verify each one at the end and report)

- [ ] Visitor can open the site and browse products without logging in.
- [ ] Each product shows photo, name and current ₹ price.
- [ ] Search and category filters work.
- [ ] Admin can securely log in and add a product.
- [ ] Admin edits a price → public page shows the new price within seconds.
- [ ] Admin replaces a product image → new image appears.
- [ ] Admin can hide/unhide and delete a product.
- [ ] Site works well on mobile phone and desktop.
- [ ] No cart, checkout, order or payment functions anywhere.
- [ ] Non-admin users cannot edit data (test RLS with anon key).
- [ ] No secrets in client code (`SUPABASE_SERVICE_ROLE_KEY` never used in client components).

---

## 11. Handover docs to write

- `docs/SETUP.md` — create Supabase project, run migrations, create storage bucket, env vars, deploy to Vercel, connect custom domain.
- `docs/ADMIN_GUIDE.md` — **plain-language guide for the owner** (no jargon): how to log in, add a product, change a price, hide a product, add a category, edit contact details. Short numbered steps.
- `docs/BACKUP.md` — how to export products (CSV/JSON from admin), how Supabase backups work, how to download storage images, how to restore.
- `README.md` — project summary, stack, scripts, links to docs, and a line confirming: **"No ordering, cart, checkout or payment features are included."**

---

## 12. Details still to get from the owner (use placeholders until then)

- Logo file (until then: text logo "Thakur Enterprises")
- Welcome message, About text
- Phone, email, address, Google Maps link
- Real product list, photos and categories
- Domain name
- Admin email(s)

Mark placeholders with `TODO(owner):` so they are easy to find.
