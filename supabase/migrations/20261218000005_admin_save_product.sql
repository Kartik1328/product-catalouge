-- =============================================================================
-- admin_save_product: create or update a product AND its photo list in one
-- transaction. Runs with the caller's rights (RLS applies) and also checks
-- is_admin() explicitly.
--
--   p_id      null to create, or the product id to update
--   p_product {name, price, short_description, description, category_id, sku,
--              availability, is_published, is_featured}
--   p_images  ordered array of {url, storage_path}; first = main photo
--
-- Returns {id, slug, old_slug, removed_paths}. removed_paths are storage files
-- of photos that were removed/replaced; the app deletes them from Storage.
-- =============================================================================

-- A product never lists the same photo twice.
create unique index product_images_product_url_key on public.product_images (product_id, url);

create or replace function public.admin_save_product(p_id uuid, p_product jsonb, p_images jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id        uuid;
  v_slug      text;
  v_old_slug  text;
  v_removed   text[];
  v_urls      text[];
begin
  if not public.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  if p_images is null or jsonb_typeof(p_images) <> 'array' or jsonb_array_length(p_images) = 0 then
    raise exception 'At least one photo is required' using errcode = '23514';
  end if;

  select array_agg(x->>'url') into v_urls from jsonb_array_elements(p_images) x;

  if p_id is null then
    insert into public.products (
      name, price, short_description, description, category_id, sku,
      availability, is_published, is_featured
    ) values (
      p_product->>'name',
      (p_product->>'price')::numeric,
      p_product->>'short_description',
      p_product->>'description',
      nullif(p_product->>'category_id', '')::uuid,
      p_product->>'sku',
      coalesce(p_product->>'availability', 'not_specified')::public.product_availability,
      coalesce((p_product->>'is_published')::boolean, false),
      coalesce((p_product->>'is_featured')::boolean, false)
    )
    returning id, slug into v_id, v_slug;
  else
    select slug into v_old_slug from public.products where id = p_id for update;
    if not found then
      raise exception 'Product not found' using errcode = 'P0002';
    end if;

    update public.products set
      name              = p_product->>'name',
      price             = (p_product->>'price')::numeric,
      short_description = p_product->>'short_description',
      description       = p_product->>'description',
      category_id       = nullif(p_product->>'category_id', '')::uuid,
      sku               = p_product->>'sku',
      availability      = coalesce(p_product->>'availability', 'not_specified')::public.product_availability,
      is_published      = coalesce((p_product->>'is_published')::boolean, false),
      is_featured       = coalesce((p_product->>'is_featured')::boolean, false)
    where id = p_id
    returning id, slug into v_id, v_slug;
  end if;

  -- Photos no longer in the list: remember their files, then delete the rows.
  select coalesce(array_agg(storage_path) filter (where storage_path is not null), '{}')
    into v_removed
    from public.product_images
    where product_id = v_id and url <> all (v_urls);

  delete from public.product_images where product_id = v_id and url <> all (v_urls);

  -- Add new photos and set the order of all of them.
  insert into public.product_images (product_id, url, storage_path, sort_order)
  select v_id, t.x->>'url', nullif(t.x->>'storage_path', ''), (t.ord - 1)::integer
  from jsonb_array_elements(p_images) with ordinality as t(x, ord)
  on conflict (product_id, url) do update set sort_order = excluded.sort_order;

  return jsonb_build_object(
    'id', v_id,
    'slug', v_slug,
    'old_slug', v_old_slug,
    'removed_paths', to_jsonb(v_removed)
  );
end;
$$;

revoke all on function public.admin_save_product(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.admin_save_product(uuid, jsonb, jsonb) to authenticated;
