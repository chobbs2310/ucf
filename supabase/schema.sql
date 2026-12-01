-- TwoDeep database schema
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.

create extension if not exists pgcrypto;

-- ---------- tables ----------
create table if not exists public.staff (
  email text primary key,
  name text default '',
  role text not null default 'staff' check (role in ('admin', 'staff')),
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  team_name text not null default 'UCF Knights',
  season int not null default 2026,
  targets jsonb not null default '{}'::jsonb,
  weights jsonb not null default '{}'::jsonb,
  public_demo boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by text
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.players (
  id text primary key,
  num int not null default 0,
  name text not null,
  pos text not null default '',
  grp text not null,
  cls text not null default '',
  ht text,
  wt int,
  home text default '',
  hs text default '',
  prev text default '',
  elig_left int not null default 1,
  depth int not null default 0,
  status text not null default 'Active',
  leave_risk boolean not null default false,
  draft_interest boolean not null default false,
  verify boolean not null default false,
  note text default '',
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists public.prospects (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  grp text not null,
  proj_grp text default '',
  listed text default '',
  src text not null default 'HS' check (src in ('HS', 'Portal', 'JUCO')),
  cls text default '',
  school text default '',
  home text default '',
  ht text default '',
  wt int,
  verified boolean not null default false,
  elig int,
  ext text default '',
  production text default '',
  film text default '',
  grades jsonb not null default '{}'::jsonb,
  strengths jsonb not null default '["","",""]'::jsonb,
  concerns jsonb not null default '["","",""]'::jsonb,
  missing jsonb not null default '["","",""]'::jsonb,
  projection text default '',
  role text default '',
  confidence text default '',
  stage text not null default 'Identified',
  staff_owner text default '',
  next_date date,
  task text default '',
  note text default '',
  source text default '',
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists public.scouts (
  id text primary key default gen_random_uuid()::text,
  team text not null,
  scout text not null,
  contact text default '',
  players text default '',
  type text default 'Practice visit',
  visit_date date,
  due_date date,
  request text default '',
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text
);

-- ---------- audit columns ----------
create or replace function public.touch() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.jwt() ->> 'email', new.updated_by);
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['players','prospects','scouts','settings'] loop
    execute format('drop trigger if exists touch_%1$s on public.%1$s', t);
    execute format('create trigger touch_%1$s before insert or update on public.%1$s for each row execute function public.touch()', t);
  end loop;
end $$;

-- ---------- access helpers ----------
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) and role = 'admin');
$$;

create or replace function public.demo_open() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select public_demo from settings where id = 1), false);
$$;

-- ---------- row level security ----------
alter table public.staff enable row level security;
alter table public.settings enable row level security;
alter table public.players enable row level security;
alter table public.prospects enable row level security;
alter table public.scouts enable row level security;

drop policy if exists staff_read on public.staff;
drop policy if exists staff_write on public.staff;
create policy staff_read on public.staff for select using (public.is_staff());
create policy staff_write on public.staff for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists settings_read on public.settings;
drop policy if exists settings_write on public.settings;
create policy settings_read on public.settings for select using (true);
create policy settings_write on public.settings for update using (public.is_staff()) with check (public.is_staff());

do $$ declare t text; begin
  foreach t in array array['players','prospects','scouts'] loop
    execute format('drop policy if exists %1$s_read on public.%1$s', t);
    execute format('drop policy if exists %1$s_write on public.%1$s', t);
    execute format('create policy %1$s_read on public.%1$s for select using (public.is_staff() or public.demo_open())', t);
    execute format('create policy %1$s_write on public.%1$s for all using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

-- Only admins may switch public demo mode or rename the team.
create or replace function public.guard_settings() returns trigger language plpgsql as $$
begin
  if (new.public_demo is distinct from old.public_demo or new.team_name is distinct from old.team_name)
     and not public.is_admin() then
    raise exception 'Only an admin can change demo mode or the team name';
  end if;
  return new;
end $$;
drop trigger if exists guard_settings on public.settings;
create trigger guard_settings before update on public.settings for each row execute function public.guard_settings();

-- ---------- live updates ----------
do $$ declare t text; begin
  foreach t in array array['players','prospects','scouts','settings'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------- API role privileges ----------
-- Newer Supabase projects don't grant table access to the API roles automatically.
-- Row level security above still decides which rows each person can see or change.
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.is_staff(), public.is_admin(), public.demo_open() to anon, authenticated;

-- ---------- migrations ----------
-- ATH prospects project to a roster group.
alter table public.prospects add column if not exists proj_grp text default '';
