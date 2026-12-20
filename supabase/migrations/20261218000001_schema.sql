-- =============================================================================
-- Thakur Enterprises catalogue — core schema
-- Tables: categories, products, product_images, site_settings, admin_users
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Turns "Steel Almirah (Large)" into "steel-almirah-large".
create or replace function public.slugify(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    nullif(
      trim(both '-' from regexp_replace(lower(coalesce(value, '')), '[^a-z0-9]+', '-', 'g')),
      ''
    ),
    'item'
  );
$$;

-- Keeps updated_at current on every UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Removes HTML tags, collapses whitespace in single-line text, and trims.
-- Defence in depth: the app also sanitises input before saving.
create or replace function public.clean_text(value text, single_line boolean default true)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(
    btrim(
      case
        when single_line
          then regexp_replace(regexp_replace(coalesce(value, ''), '<[^>]*>', '', 'g'), '\s+', ' ', 'g')
        else regexp_replace(coalesce(value, ''), '<[^>]*>', '', 'g')
      end
    ),
    ''
  );
$$;

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique
              check (char_length(name) between 1 and 80),
  slug        text not null unique,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index categories_sort_idx on public.categories (sort_order, name);

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
create type public.product_availability as enum ('in_stock', 'out_of_stock', 'not_specified');

create table public.products (
  id                 uuid primary key default gen_random_uuid(),
  name               text not null
                     check (char_length(name) between 2 and 120),
  slug               text not null unique,
  price              numeric(12, 2) not null check (price >= 0),
  short_description  text check (short_description is null or char_length(short_description) <= 300),
  description        text check (description is null or char_length(description) <= 10000),
  category_id        uuid references public.categories (id) on delete set null,
  sku                text unique check (sku is null or char_length(sku) <= 60),
  availability       public.product_availability not null default 'not_specified',
  is_published       boolean not null default false,
  is_featured        boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index products_category_idx  on public.products (category_id);
create index products_published_idx on public.products (is_published, created_at desc);
create index products_featured_idx  on public.products (is_featured) where is_published and is_featured;

-- ---------------------------------------------------------------------------
-- product_images
-- ---------------------------------------------------------------------------
create table public.product_images (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  url           text not null,
  storage_path  text,          -- null for images not stored in our bucket (e.g. seed data)
  sort_order    integer not null default 0,  -- 0 = main photo
  created_at    timestamptz not null default now()
);

create index product_images_product_idx on public.product_images (product_id, sort_order);

-- ---------------------------------------------------------------------------
-- site_settings (exactly one row, id = true)
-- ---------------------------------------------------------------------------
create table public.site_settings (
  id               boolean primary key default true check (id),
  business_name    text not null default 'Thakur Enterprises',
  tagline          text,
  welcome_message  text,
  about_text       text,
  logo_url         text,
  phone            text,
  email            text,
  address          text,
  map_embed_url    text,
  show_phone       boolean not null default true,
  show_email       boolean not null default true,
  show_address     boolean not null default true,
  show_map         boolean not null default true,
  seo_title        text,
  seo_description  text,
  share_image_url  text,
  updated_at       timestamptz not null default now()
);

-- Placeholder content. TODO(owner): replace via /admin/settings.
insert into public.site_settings (
  business_name, tagline, welcome_message, about_text, seo_title, seo_description
) values (
  'Thakur Enterprises',
  'Quality products at honest prices',
  'Welcome! Browse our full range of products and current prices.',
  'Thakur Enterprises is a trusted local business. TODO(owner): add your story here.',
  'Thakur Enterprises — Product Catalogue',
  'Browse the Thakur Enterprises product catalogue with current prices.'
);

-- ---------------------------------------------------------------------------
-- admin_users — rows are added manually by the developer (see docs/SETUP.md)
-- ---------------------------------------------------------------------------
create table public.admin_users (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Normalisation + slug triggers
-- ---------------------------------------------------------------------------

-- Picks "base", "base-2", "base-3", ... so the slug is unique in the table.
create or replace function public.unique_slug(tbl regclass, base text, self_id uuid)
returns text
language plpgsql
set search_path = ''
as $$
declare
  candidate text := base;
  n integer := 1;
  taken boolean;
begin
  loop
    execute format('select exists(select 1 from %s where slug = $1 and id is distinct from $2)', tbl)
      into taken using candidate, self_id;
    exit when not taken;
    n := n + 1;
    candidate := base || '-' || n;
  end loop;
  return candidate;
end;
$$;

create or replace function public.categories_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name := public.clean_text(new.name);
  if tg_op = 'INSERT' or new.name is distinct from old.name
     or coalesce(new.slug, '') = '' then
    new.slug := public.unique_slug('public.categories', public.slugify(new.name), new.id);
  end if;
  return new;
end;
$$;

-- The slug follows the name: renaming a product changes its URL. The app
-- revalidates both the old and the new URL after saving.
create or replace function public.products_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.name              := public.clean_text(new.name);
  new.short_description := public.clean_text(new.short_description);
  new.description       := public.clean_text(new.description, false);
  new.sku               := public.clean_text(new.sku);
  if tg_op = 'INSERT' or new.name is distinct from old.name
     or coalesce(new.slug, '') = '' then
    new.slug := public.unique_slug('public.products', public.slugify(new.name), new.id);
  end if;
  return new;
end;
$$;

create trigger categories_before_write
  before insert or update on public.categories
  for each row execute function public.categories_before_write();

create trigger products_before_write
  before insert or update on public.products
  for each row execute function public.products_before_write();

create trigger categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();
