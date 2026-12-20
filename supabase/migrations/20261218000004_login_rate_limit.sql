-- =============================================================================
-- Basic login rate limiting for /admin/login
-- The app hashes (client IP + email) into a 64-char key. After 5 failed attempts
-- within 15 minutes that key is blocked until the window passes.
-- The table has RLS on and no policies: it is only reachable through the
-- SECURITY DEFINER functions below.
-- =============================================================================

create table public.login_attempts (
  id            bigint generated always as identity primary key,
  key           text not null check (char_length(key) = 64),
  attempted_at  timestamptz not null default now()
);

create index login_attempts_key_time_idx on public.login_attempts (key, attempted_at desc);

alter table public.login_attempts enable row level security;
revoke all on public.login_attempts from anon, authenticated;

-- How many attempts are left in the current 15-minute window (0 = blocked).
create or replace function public.login_attempts_remaining(p_key text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select greatest(0, 5 - count(*))::integer
  from public.login_attempts
  where key = p_key
    and attempted_at > now() - interval '15 minutes';
$$;

-- Records one failed attempt. Also tidies rows older than a day.
create or replace function public.record_failed_login(p_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_key is null or char_length(p_key) <> 64 then
    raise exception 'invalid key';
  end if;
  delete from public.login_attempts where attempted_at < now() - interval '1 day';
  insert into public.login_attempts (key) values (p_key);
end;
$$;

-- Clears the counter after a successful login (only a logged-in user can call it).
create or replace function public.clear_failed_logins(p_key text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.login_attempts where key = p_key;
$$;

revoke all on function public.login_attempts_remaining(text) from public;
revoke all on function public.record_failed_login(text) from public;
revoke all on function public.clear_failed_logins(text) from public, anon;
grant execute on function public.login_attempts_remaining(text) to anon, authenticated;
grant execute on function public.record_failed_login(text) to anon, authenticated;
grant execute on function public.clear_failed_logins(text) to authenticated;
