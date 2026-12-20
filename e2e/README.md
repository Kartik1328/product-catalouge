# Browser tests

```bash
npm run test:e2e              # all suites
npm run test:e2e -- products  # one suite: public | auth | products | settings | responsive
```

The runner (`run.mjs`) builds the app against `mock-supabase.mjs`, an in-memory stand-in for
the parts of Supabase the app uses (REST, Auth, Storage). It then starts the app and drives
Google Chrome through each suite, with fresh data for every suite. No Supabase project, Docker
or `.env.local` is needed.

- **Chrome**: uses the normal install location. Set `CHROME_PATH` if yours is elsewhere.
- **Output**: screenshots go to `e2e/output/` (git-ignored).
- **Build folders**: `.next-e2e-base/` and `.next-e2e/` (git-ignored); your `.next` is untouched.

| Suite        | What it checks                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `public`     | Visitor view without login: cards show photo, name and ₹ price; search, category filter and sort; product page; enquiry-only contact; no commerce wording or login links |
| `auth`       | Login, wrong password, rate limit, non-admin refused, logout, `/admin` locked when logged out                                                                            |
| `products`   | Add/edit product, price change visible on the public page, photo upload/replace/reorder, hide/unhide (→ 404), feature, delete                                            |
| `settings`   | Categories (add, rename, reorder, delete), site settings and contact toggles, logo upload/replace, CSV/JSON export                                                       |
| `responsive` | Every public page and main admin pages at 360/768/1280 px: no sideways scroll, tap targets ≥ 44 px, alt text, body text ≥ 16 px                                          |

The mock is test-only. It is not a faithful PostgREST implementation, and it does not enforce
RLS. Row-level security is tested against real Postgres in `npm run test:db`.
