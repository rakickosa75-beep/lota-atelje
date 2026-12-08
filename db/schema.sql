-- LOTA ATELJE STUDIO
-- Šema za Supabase. Aplikacija za domaći trenutno čuva iste podatke u data/lota.json
-- da radi bez naloga u oblaku. Ovaj fajl se pušta u Supabase SQL editoru kad projekat postoji.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  onboarding_completed boolean not null default false,
  token_balance integer not null default 0 check (token_balance >= 0),
  studio_name text not null default '',
  city text not null default '',
  garment_types text[] not null default '{}',
  style text not null default '',
  audiences text[] not null default '{}',
  platforms text[] not null default '{}',
  logo_path text,
  stripe_customer_id text unique,
  suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_email_key on public.profiles (email);

create table if not exists public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('text', 'image')),
  text_mode text,
  platform text,
  wearer text,
  prompt text not null default '',
  input_image_path text,
  output_text text,
  output_image_path text,
  model text not null default '',
  status text not null check (status in ('reserved', 'succeeded', 'failed')),
  tokens_charged integer not null default 0,
  error_code text,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index if not exists generations_user_created_idx on public.generations (user_id, created_at desc);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  stripe_invoice_id text unique,
  plan text not null check (plan in ('monthly', 'yearly')),
  amount_cents integer not null,
  tokens_granted integer not null,
  created_at timestamptz not null default now()
);

create table if not exists public.stripe_events (
  id text primary key,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz not null default now()
);

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id),
  action text not null,
  target_user_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.generations enable row level security;
alter table public.payments enable row level security;
alter table public.stripe_events enable row level security;
alter table public.admin_audit_log enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and suspended = false
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create policy profiles_select on public.profiles for select to authenticated
  using ((id = (select auth.uid()) and suspended = false) or public.is_admin());

create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) and suspended = false)
  with check (id = (select auth.uid()) and suspended = false);

create policy generations_select on public.generations for select to authenticated
  using (
    (user_id = (select auth.uid()) and exists (
      select 1 from public.profiles p where p.id = (select auth.uid()) and p.suspended = false
    ))
    or public.is_admin()
  );

create policy payments_select on public.payments for select to authenticated
  using (
    (user_id = (select auth.uid()) and exists (
      select 1 from public.profiles p where p.id = (select auth.uid()) and p.suspended = false
    ))
    or public.is_admin()
  );

create or replace function public.protect_profile()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt()->>'role', '') = 'service_role' then
    return new;
  end if;
  if new.role is distinct from old.role
    or new.token_balance is distinct from old.token_balance
    or new.stripe_customer_id is distinct from old.stripe_customer_id
    or new.suspended is distinct from old.suspended
    or new.email is distinct from old.email then
    raise exception 'Ove podatke menja samo server.';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile on public.profiles;
create trigger protect_profile before update on public.profiles
  for each row execute function public.protect_profile();
