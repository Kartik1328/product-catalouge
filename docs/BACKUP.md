# Backups and restoring

Your catalogue has two parts to protect:

1. **The data:** products, prices, categories and site settings, stored in the Supabase
   database.
2. **The photos:** stored in Supabase Storage, in the `product-images` bucket.

The website code itself is safe in GitHub, and Vercel can rebuild it any time.

## What to do, and how often

| Who                 | How often                           | What                                                    | Section |
| ------------------- | ----------------------------------- | ------------------------------------------------------- | ------- |
| Owner               | Monthly, and before big changes     | Admin → Export → **Download CSV** and **Download JSON** | 1       |
| Developer / helper  | Every 3 months, and before upgrades | Full database copy plus all photos                      | 2, 3    |
| Supabase (Pro plan) | Automatically, daily                | Database backups you can restore from the dashboard     | 4       |

Keep backup files in at least two places, e.g. Google Drive and an external disk.
**Never put backups in the GitHub repository.** The `backups/` folder is git-ignored for
this reason.

---

## 1. Export from the admin (owner, no technical knowledge needed)

1. Log in at `/admin` and tap **Export**.
2. **Download CSV:** every product (shown and hidden) with price, category, availability,
   descriptions and photo links. It opens in Excel or Google Sheets, and ₹ and Hindi text
   display correctly.
3. **Download JSON:** a fuller copy: products, categories and site settings (contact
   details, welcome text, etc.).
4. Save both files somewhere safe. The file names include the date.

These files contain photo **links**, not the photos themselves. To save the photos, see
section 3.

## 2. Full database copy (developer)

This is the copy to use if the whole database is lost. You need the Supabase CLI (run
through `npx`) and the database password from setup.

```bash
npx supabase login
npx supabase link --project-ref YOUR-PROJECT-REF

mkdir -p backups
npx supabase db dump --data-only -f backups/data-$(date +%F).sql
```

- The **structure** (tables, security rules, storage bucket) comes from
  `supabase/migrations/`, so only the **data** needs dumping.
- Login accounts (Supabase Auth) are **not** in this dump. After a restore you
  re-create the admin login(s) (section 5).

## 3. Download all photos (developer)

Take a fresh JSON export (section 1), then run:

```bash
npm run backup:images -- ~/Downloads/thakur-enterprises-products-YYYY-MM-DD.json
```

This downloads every product photo, plus the logo and share image, into
`backups/images/`, keeping the folders as they are in storage (`products/…`, `site/…`).
Run it again any time: files already downloaded are skipped, so later runs are quick. No
keys are needed, because the photos are public.

**No command line?** In Supabase → **Storage** → `product-images`, you can download files
one at a time.

## 4. Supabase's own backups

- **Pro plan:** Supabase takes a daily backup of the database and keeps it for several
  days. Restore one from **Database → Backups**. A point-in-time recovery add-on can
  restore to any minute.
- **Free plan:** you can't download or restore Supabase's backups, and inactive free
  projects can be paused. **On the free plan, your own exports (sections 1–3) are your
  backup.**
- Supabase's backups cover the **database only**, not the photos in Storage. Keep using
  section 3.

Plans change. Check the current details on Supabase's pricing page.

---

## 5. Restoring

### A product was deleted or changed by mistake

There's no undo. Use your latest CSV:

1. Open the CSV in Excel or Google Sheets and find the product.
2. In the admin, **Add product** and copy the details back in.
3. For the photo, use the downloaded copy from `backups/images/products/` (section 3). If
   you don't have one, use the original photo from your phone.

### A whole category was deleted

The products were not deleted. They're marked "Uncategorised". Re-create the category,
then edit each product to choose it again. In **Products**, filter by **Uncategorised**
to find them.

### The whole database is lost or broken (developer)

**On Supabase Pro:** restore the latest daily backup in **Database → Backups**. That's all.

**From your own backup**, into the same project (after a reset) or into a new one:

1. **New project only:** follow [SETUP.md](SETUP.md) steps 1–3: create the project,
   apply the migrations, and lock down sign-ups.
2. Clear the placeholder settings row the migrations created, so it doesn't clash with
   your backup. In the **SQL Editor**, run:

   ```sql
   delete from public.site_settings;
   delete from public.admin_users;   -- login accounts aren't in the dump; re-added in step 6
   ```

3. Load the data. Find the connection string in Supabase → **Connect** (use the
   "Session pooler" or "Direct" string), then run:

   ```bash
   psql "postgresql://postgres...YOUR-CONNECTION-STRING" -f backups/data-YYYY-MM-DD.sql
   ```

   If it reports an error about `admin_users`, edit that table's lines out of the `.sql`
   file and run it again on a fresh project.

4. Put the photos back. Either upload with the CLI (linked to the new project):

   ```bash
   npx supabase storage cp -r backups/images/products ss:///product-images/products --experimental
   npx supabase storage cp -r backups/images/site ss:///product-images/site --experimental
   ```

   or, in the dashboard: **Storage → product-images**, create the folders `products` and
   `site`, and upload the files into the matching folder. Keep the file names exactly.

5. **New project only:** the photo links still point at the old project address. Fix them
   in the **SQL Editor** (use your real old and new addresses):

   ```sql
   update public.product_images
     set url = replace(url, 'https://OLD-REF.supabase.co', 'https://NEW-REF.supabase.co');
   update public.site_settings
     set logo_url        = replace(logo_url,        'https://OLD-REF.supabase.co', 'https://NEW-REF.supabase.co'),
         share_image_url = replace(share_image_url, 'https://OLD-REF.supabase.co', 'https://NEW-REF.supabase.co');
   ```

6. Re-create the admin login(s): [SETUP.md](SETUP.md) step 4.
7. **New project only:** update the Vercel environment variables to the new project's URL
   and anon key ([SETUP.md](SETUP.md) step 7), then **Redeploy**.
8. Open the website and check a few products, their photos and prices, and the contact page.

### Only a JSON/CSV export, no database copy

The exports hold everything needed to rebuild the catalogue, but there's no one-click
import. For a small catalogue, re-enter the products through the admin (section 5,
first case). For a large one, ask a developer to write a short import from the JSON file.
Its fields match the database columns.

---

## Test your backups

A backup you've never restored is a guess. Once a year, or after setting this up, restore
the latest database copy and photos into a **separate free Supabase project** (steps 1–5
above), point a local copy of the site at it (`.env.local`), and check that it looks right.
Then delete that test project.
