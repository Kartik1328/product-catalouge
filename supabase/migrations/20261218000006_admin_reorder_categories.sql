-- =============================================================================
-- admin_reorder_categories: saves the display order of categories in one go.
-- p_ids lists category ids in the new order; position 1 = shown first.
-- =============================================================================

create or replace function public.admin_reorder_categories(p_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  update public.categories c
  set sort_order = t.ord::integer
  from unnest(p_ids) with ordinality as t(id, ord)
  where c.id = t.id;
end;
$$;

revoke all on function public.admin_reorder_categories(uuid[]) from public, anon;
grant execute on function public.admin_reorder_categories(uuid[]) to authenticated;
