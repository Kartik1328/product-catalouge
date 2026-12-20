# Thakur Enterprises — Product Catalogue

An online product catalogue for Thakur Enterprises. Visitors browse products with photos
and current ₹ prices, search and filter by category, and contact the business. A secure
admin dashboard at `/admin` lets the owner manage products, prices, photos, categories and
contact details. Changes appear on the public site within seconds.

**No ordering, cart, checkout or payment features are included.** The site is view-only by
design. Enquiries go by phone or email. `npm run check:no-commerce` fails the build if
commerce wording or payment code appears in `src/`.

## Documentation

| Document                                     | For                                                           |
| -------------------------------------------- | ------------------------------------------------------------- |
| [docs/SETUP.md](docs/SETUP.md)               | Creating Supabase, deploying to Vercel, connecting the domain |
| [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md)   | The owner: day-to-day use of the dashboard, in plain language |
| [docs/BACKUP.md](docs/BACKUP.md)             | Exports, database and photo backups, and restoring            |
| [docs/DECISIONS.md](docs/DECISIONS.md)       | Choices made during the build, and why                        |
| [docs/BUILD_PROMPT.md](docs/BUILD_PROMPT.md) | The original brief                                            |
| [e2e/README.md](e2e/README.md)               | Browser tests                                                 |

## Stack

- **Next.js 15** (App Router, React 19, TypeScript strict): pages are pre-rendered and
  refreshed on change (ISR + on-demand revalidation)
- **Tailwind CSS v4** + **shadcn/ui** (Base UI)
- **Supabase**: Postgres with Row Level Security on every table, Auth (admin logins
  only, sign-ups off), Storage (product photos)
- **Zod** + **react-hook-form** for validation, shared by forms and server actions
- **browser-image-compression**: photos are shrunk in the browser before upload;
  `next/image` serves AVIF/WebP at the right size
- **Vercel** hosting

### Security in brief

- Every write is checked three times: middleware, the admin layout, and each server
  action. Row Level Security in the database (`is_admin()`) sits underneath all three.
- Only the public anon key is used. **The service-role key is not used anywhere.**
- Logins are rate-limited (5 failures per 15 minutes per email + IP). Non-admin
  accounts are signed out.
- Uploads are limited to JPEG/PNG/WebP up to 5 MB, in admin-only storage paths.
- Text is stripped of HTML. CSV exports are protected against spreadsheet formula
  injection.

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in your Supabase URL and anon key
npm run dev                  # http://localhost:3000 (admin: /admin)
```

The database must be set up first. See [docs/SETUP.md](docs/SETUP.md).

**Preview mode (no database).** `npm run dev:demo` runs the site on 18 built-in sample products
with real photos. The admin opens with a demo login, filled in for you
(`demo@example.com` / `preview2026`). You can look at every screen, but saving is turned off.
`vercel.json` makes Vercel build this preview (`npm run build:demo`), so a fresh Vercel import
gives a shareable link with no setup. **Remove `buildCommand` from `vercel.json` when you go live
with a real database** (see docs/SETUP.md, step 7).

## Scripts

| Script                                           | What it does                                                                     |
| ------------------------------------------------ | -------------------------------------------------------------------------------- |
| `npm run dev`                                    | Development server                                                               |
| `npm run dev:demo` / `build:demo` / `start:demo` | Preview mode: sample products, demo admin login, no database, saving off         |
| `npm run build` / `start`                        | Production build (runs the view-only check first) / serve it                     |
| `npm run lint`                                   | ESLint                                                                           |
| `npm run typecheck`                              | TypeScript, no emit                                                              |
| `npm run format` / `format:check`                | Prettier (with Tailwind class sorting)                                           |
| `npm run check:no-commerce`                      | Fails if cart/checkout/payment wording or code appears in `src/`                 |
| `npm run test:db`                                | Database tests (RLS, rate limit, save functions) on in-process Postgres (PGlite) |
| `npm run test:e2e`                               | Production build + Chrome tests against a mock Supabase (`e2e/`)                 |
| `npm run check`                                  | lint + typecheck + view-only check + database tests                              |
| `npm run db:types`                               | Regenerate `src/lib/supabase/database.types.ts` from the live project            |
| `npm run backup:images`                          | Download all photos listed in a JSON export (see BACKUP.md)                      |

CI (`.github/workflows/ci.yml`) runs formatting, lint, typecheck, the view-only check, the
database tests and the browser tests on every push and pull request.

## Project layout

```
src/
  app/(public)/      Home, catalogue, product pages, about, contact
  app/admin/         Login and dashboard (products, categories, settings, export)
  actions/           Server actions (all admin writes)
  components/        public/, admin/, ui/ (shadcn)
  lib/               Supabase clients, queries, validation, auth, formatting
  middleware.ts      Protects /admin
supabase/
  migrations/        Schema, RLS, storage, rate limit, transactional save functions
  seed.sql           Sample data, for local testing only
scripts/             View-only check, database tests, photo backup
e2e/                 Browser tests and the mock Supabase
docs/                Setup, admin guide, backup, decisions
```

## Still needed from the owner

Placeholders are marked `TODO(owner):`. Most are filled in from **Admin → Settings**,
with no code changes:

- Logo (until then, the text logo "Thakur Enterprises")
- Welcome message and About text
- Phone, email, address, Google Maps link
- The real products, photos and categories
- The domain name
- The admin email address(es)
