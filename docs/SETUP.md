# Setup and deployment

This guide takes the project from code to a live website. It is written for whoever sets
the site up (a developer, or a technically confident owner). Budget about an hour.

You need free accounts on [GitHub](https://github.com), [Supabase](https://supabase.com)
and [Vercel](https://vercel.com), plus [Node.js](https://nodejs.org) 20 or newer on your
computer.

The order matters: **database first, then the website.** The website is pre-built from
the database, so a deploy fails if the database isn't ready.

---

## 1. Create the Supabase project

1. In Supabase, click **New project**.
2. Name it, e.g. `thakur-catalogue`.
3. Choose the region closest to your visitors (for India: **Mumbai, `ap-south-1`**).
4. Set a strong database password and keep it somewhere safe (a password manager). You
   only need it for the command line in step 2.
5. Wait for the project to finish setting up (about 2 minutes).

## 2. Create the database tables, security rules and photo storage

Everything lives in `supabase/migrations/`, as six files to apply **in order**:

| File                               | What it does                                                   |
| ---------------------------------- | -------------------------------------------------------------- |
| `…01_schema.sql`                   | Tables: categories, products, photos, site settings, admins    |
| `…02_rls.sql`                      | Row Level Security: visitors read only; only admins can change |
| `…03_storage.sql`                  | The `product-images` storage bucket and who may upload         |
| `…04_login_rate_limit.sql`         | Locks out an email/IP after 5 wrong passwords in 15 minutes    |
| `…05_admin_save_product.sql`       | Saves a product and its photos in one step                     |
| `…06_admin_reorder_categories.sql` | Saves the category order in one step                           |

**Option A: command line (recommended)**

```bash
npx supabase login
npx supabase link --project-ref YOUR-PROJECT-REF   # asks for the database password
npx supabase db push                               # applies all six migrations
```

The project ref is the part of your project URL before `.supabase.co`.

**Option B: no command line**

In Supabase → **SQL Editor** → **New query**, paste the whole contents of each migration
file, one at a time **in the order above**, and click **Run**. Each one should say
"Success".

**Check it worked:**

- **Table Editor** shows `categories`, `products`, `product_images`, `site_settings`,
  `admin_users` and `login_attempts`, each marked "RLS enabled".
- **Storage** shows a public bucket called `product-images`. The migration creates the
  bucket for you; don't create one by hand.

> ⚠️ **Do not run `supabase/seed.sql` on the live project.** It adds "(Sample)" products
> and is for local testing only.

## 3. Lock down sign-ups and passwords

Only people you create can log in. Visitors never have accounts.

In Supabase → **Authentication**:

1. **Sign In / Providers**: turn **off** "Allow new users to sign up". Keep **Email**
   enabled. Leave every other provider off.
2. **Password settings** (under Sign In / Providers → Email, or Policies, depending on
   the dashboard version): set the minimum password length to **10**. Turn on the
   leaked-password check if your plan offers it.
3. **URL Configuration**: set **Site URL** to your website address, e.g.
   `https://www.thakurenterprises.in`. Use the Vercel address until the domain is
   connected.

## 4. Create the admin login(s)

1. **Authentication → Users → Add user → Create new user.**
2. Enter the owner's email and a strong password (10+ characters).
3. Tick **Auto Confirm User**, then click **Create user**.
4. Give that user admin rights: **SQL Editor → New query**, run the following (with the
   real email):

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'owner@example.com';
   ```

   It should say "1 row affected". If it says 0, the email doesn't match the user
   exactly.

Repeat for each admin. A login that exists in Authentication but **not** in
`admin_users` cannot get into the dashboard: the app signs it straight out.

**To remove an admin:** delete the user in Authentication → Users. That also removes
their admin row automatically.

**Forgotten password:** there is no "forgot password" link on the site (deliberately,
since there are no public accounts). Delete the user in Authentication → Users and create
them again with a new password, then repeat the SQL above. Don't use Supabase's "send
password recovery" email: the site has no page to receive it.

## 5. Get the keys

In Supabase → **Project Settings → API** (or **API Keys**), copy:

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

The anon key is safe in the browser: Row Level Security limits what it can do.

> **Never put the `service_role` / secret key anywhere in this project.** It bypasses
> all security. This app doesn't use it.

## 6. Run it on your computer (optional but recommended)

```bash
npm install
cp .env.example .env.local     # then fill in the three values below
npm run dev                    # http://localhost:3000, admin at /admin
```

`.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

`.env.local` is git-ignored. Never commit it.

> Without `.env.local` the site isn't connected to a database, and in development every page
> shows a yellow "Not connected to a database" warning. To look around before setting up
> Supabase, run `npm run dev:demo` instead (preview mode: sample products, demo admin login,
> saving off).

## 7. Deploy to Vercel

1. Push the code to a GitHub repository. Private is fine.
2. In Vercel: **Add New… → Project**, then import the repository. Vercel detects Next.js;
   leave the build settings as they are.
3. Before deploying, open **Environment Variables** and add, for Production (and
   Preview if you use it):

   | Name                            | Value                                                         |
   | ------------------------------- | ------------------------------------------------------------- |
   | `NEXT_PUBLIC_SUPABASE_URL`      | from step 5                                                   |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from step 5                                                   |
   | `NEXT_PUBLIC_SITE_URL`          | `https://your-project.vercel.app` for now (no trailing slash) |

4. **Turn off preview mode first.** While the site was being shown as a preview, `vercel.json`
   told Vercel to build it with sample data (`npm run build:demo`). Delete the `buildCommand`
   line from `vercel.json` (or the whole file) and push. Otherwise the live site keeps showing
   the sample products.
5. Click **Deploy**.
6. Open the site. It shows the placeholder welcome text. Log in at `/admin` with the
   account from step 4, then follow [ADMIN_GUIDE.md](ADMIN_GUIDE.md) to fill in
   **Settings** and add categories and products.

> Environment variables are baked in when the site is built. **After changing one, go to
> Deployments → ⋯ → Redeploy.**

## 8. Connect your own domain

1. Vercel → your project → **Settings → Domains → Add**. Enter e.g.
   `thakurenterprises.in`, and let Vercel add `www.` too.
2. Vercel shows the DNS records to create. At the company you bought the domain from
   (GoDaddy, Hostinger, BigRock…), open the DNS settings and add **exactly** those records.
   Typically that's an `A` record for the bare domain and a `CNAME` for `www`.
3. Wait until Vercel shows "Valid Configuration". Usually minutes, sometimes a few hours.
   Vercel issues the HTTPS certificate automatically.
4. Update the site address everywhere:
   - Vercel env var `NEXT_PUBLIC_SITE_URL` → `https://www.thakurenterprises.in`, then
     **Redeploy**. This is used for the sitemap, Google and share previews.
   - Supabase → Authentication → URL Configuration → **Site URL** → the same address.
5. Optional: register the site in [Google Search Console](https://search.google.com/search-console)
   and submit `https://YOUR-DOMAIN/sitemap.xml`.

## 9. Check the security after going live

Run from any computer. Replace the URL and key with yours. Each of these must **fail**
(or change nothing), because visitors can only read:

```bash
URL=https://YOUR-PROJECT-REF.supabase.co
KEY=your-anon-key

# Try to change a price as a visitor → expect an error or an empty [] result
curl -s -X PATCH "$URL/rest/v1/products?price=gt.0" \
  -H "apikey: $KEY" -H "Authorization: Bearer $KEY" \
  -H "Content-Type: application/json" -H "Prefer: return=representation" \
  -d '{"price": 1}'

# Try to read the admin list → expect []
curl -s "$URL/rest/v1/admin_users?select=*" -H "apikey: $KEY" -H "Authorization: Bearer $KEY"

# Try to see hidden products → expect only published ones
curl -s "$URL/rest/v1/products?select=name,is_published&is_published=eq.false" \
  -H "apikey: $KEY" -H "Authorization: Bearer $KEY"
```

The same rules are tested automatically by `npm run test:db`, against a real Postgres.

## 10. Good to know

- **Supabase free plan:** free projects can be paused after a period of no activity, and
  they don't include downloadable daily backups. For a business site, consider the Pro plan.
  Check Supabase's current pricing page for the exact terms. See [BACKUP.md](BACKUP.md).
- **How fast changes appear:** admin changes show on the public site immediately (the
  pages for that product are refreshed). Anything else refreshes within about a minute.
- **Database type definitions:** after changing the database schema, run
  `SUPABASE_PROJECT_ID=your-ref npm run db:types` to refresh
  `src/lib/supabase/database.types.ts`.
- **Continuous integration:** GitHub runs every check on each push; see
  `.github/workflows/ci.yml`. It needs no secrets.

## Troubleshooting

| Problem                                            | Fix                                                                                                                   |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Vercel build fails with "Could not load …"         | The database isn't reachable or migrations aren't applied. Check step 2 and the env vars, then redeploy.              |
| Build fails with "Missing environment variable"    | Add the variable in Vercel (step 7) and redeploy.                                                                     |
| Login says "Wrong email or password"               | Check the user exists and is confirmed (step 4). After 5 wrong tries, wait 15 minutes.                                |
| Login works but you're sent back to the login page | The user isn't in `admin_users`. Run the SQL in step 4.                                                               |
| Photos don't appear                                | Check the `product-images` bucket exists and is **public** (step 2), and `NEXT_PUBLIC_SUPABASE_URL` is exactly right. |
| Old domain in the sitemap or share previews        | Update `NEXT_PUBLIC_SITE_URL` and **redeploy**.                                                                       |
