-- =============================================================================
-- Row Level Security
--   Public (anon):  read published products + their images, all categories,
--                   site settings. Nothing else, and never write.
--   Admins:         full access, via public.is_admin().
-- =============================================================================

-- True when the current logged-in user is listed in admin_users.
-- SECURITY DEFINER so it can read admin_users regardless of that table's RLS.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Internal helper used by the slug triggers. Triggers run as the calling user,
-- so logged-in users need EXECUTE; anonymous visitors do not.
revoke all on function public.unique_slug(regclass, text, uuid) from public, anon;
grant execute on function public.unique_slug(regclass, text, uuid) to authenticated;

alter table public.categories     enable row level security;
alter table public.products       enable row level security;
alter table public.product_images enable row level security;
alter table public.site_settings  enable row level security;
alter table public.admin_users    enable row level security;

-- Defence in depth: anonymous visitors can never write, even if a policy is
-- added by mistake later.
revoke insert, update, delete, truncate on
  public.categories, public.products, public.product_images,
  public.site_settings, public.admin_users
from anon;

-- admin_users is managed only from the Supabase dashboard (service role).
revoke insert, update, delete, truncate on public.admin_users from authenticated;

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------
create policy "Anyone can read categories"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "Admins can insert categories"
  on public.categories for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update categories"
  on public.categories for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete categories"
  on public.categories for delete
  to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
create policy "Anyone can read published products; admins read all"
  on public.products for select
  to anon, authenticated
  using (is_published or (select public.is_admin()));

create policy "Admins can insert products"
  on public.products for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update products"
  on public.products for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete products"
  on public.products for delete
  to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- product_images
-- ---------------------------------------------------------------------------
create policy "Anyone can read images of published products; admins read all"
  on public.product_images for select
  to anon, authenticated
  using (
    (select public.is_admin())
    or exists (
      select 1 from public.products p
      where p.id = product_images.product_id and p.is_published
    )
  );

create policy "Admins can insert product images"
  on public.product_images for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update product images"
  on public.product_images for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete product images"
  on public.product_images for delete
  to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- site_settings (single row: read by all, updated by admins; no insert/delete)
-- ---------------------------------------------------------------------------
create policy "Anyone can read site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

create policy "Admins can update site settings"
  on public.site_settings for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke insert, delete, truncate on public.site_settings from authenticated;

-- ---------------------------------------------------------------------------
-- admin_users (a user may see their own row; admins see all)
-- ---------------------------------------------------------------------------
create policy "Users can read own admin row; admins read all"
  on public.admin_users for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
