-- FAI LAB: accounts, private reports, published experiments.
-- Paste into the Supabase SQL editor and run once.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  subject_no bigint generated always as identity unique,
  initials text not null default '' check (char_length(initials) <= 4),
  created_at timestamptz not null default now()
);
create table public.reports (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check (char_length(id) between 1 and 40),
  body jsonb not null check (octet_length(body::text) < 100000),
  updated_at bigint not null,
  deleted boolean not null default false,
  primary key (user_id, id)
);
create table public.experiments (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  body jsonb not null check (octet_length(body::text) < 50000),
  updated_at timestamptz not null default now()
);
-- People who may publish experiments. Add yourself from the SQL editor (see README).
create table public.admins (user_id uuid primary key references auth.users on delete cascade);

-- Each new account gets a subject number.
create function public.on_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.profiles (id) values (new.id) on conflict do nothing; return new; end $$;
create trigger new_user after insert on auth.users for each row execute function public.on_new_user();

-- An older copy from another device never overwrites a newer one.
create function public.keep_newer() returns trigger language plpgsql set search_path = '' as $$
begin if new.updated_at < old.updated_at then return null; end if; return new; end $$;
create trigger keep_newer before update on public.reports for each row execute function public.keep_newer();

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create function public.delete_my_account() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid() $$;

revoke all on function public.on_new_user(), public.keep_newer(), public.is_admin(), public.delete_my_account() from public, anon;
grant execute on function public.is_admin(), public.delete_my_account() to authenticated;

alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.experiments enable row level security;
alter table public.admins enable row level security;

revoke all on public.profiles, public.reports, public.experiments, public.admins from anon, authenticated;
grant select, update (initials) on public.profiles to authenticated;
grant select, insert, update on public.reports to authenticated;
grant select on public.experiments to anon, authenticated;
grant insert, update, delete on public.experiments to authenticated;
grant select on public.admins to authenticated;

create policy "own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own initials" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own reports" on public.reports for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "everyone reads experiments" on public.experiments for select to anon, authenticated using (true);
create policy "admins publish" on public.experiments for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "see own admin row" on public.admins for select to authenticated using (user_id = (select auth.uid()));
