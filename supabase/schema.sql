-- =====================================================================
-- KOVA V2 — Schéma Supabase (Optionnel / Dormant tant que non configuré)
-- Sécurité : Row Level Security (RLS) activée sur toutes les tables
-- =====================================================================

-- 1. Profils utilisateurs (préférences & hash PIN)
create table if not exists public.kova_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  pin_hash text,
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  neon_intensity text not null default 'high' check (neon_intensity in ('high', 'medium', 'low')),
  active_account_id text,
  updated_at timestamptz not null default now()
);

alter table public.kova_profiles enable row level security;

drop policy if exists "kova_profiles_select_own" on public.kova_profiles;
create policy "kova_profiles_select_own"
  on public.kova_profiles for select
  using (auth.uid() = user_id);

drop policy if exists "kova_profiles_insert_own" on public.kova_profiles;
create policy "kova_profiles_insert_own"
  on public.kova_profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "kova_profiles_update_own" on public.kova_profiles;
create policy "kova_profiles_update_own"
  on public.kova_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "kova_profiles_delete_own" on public.kova_profiles;
create policy "kova_profiles_delete_own"
  on public.kova_profiles for delete
  using (auth.uid() = user_id);

-- 2. Comptes KOVA (strictement cloisonnés par utilisateur et par id)
create table if not exists public.kova_accounts (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.kova_accounts enable row level security;

drop policy if exists "kova_accounts_select_own" on public.kova_accounts;
create policy "kova_accounts_select_own"
  on public.kova_accounts for select
  using (auth.uid() = user_id);

drop policy if exists "kova_accounts_insert_own" on public.kova_accounts;
create policy "kova_accounts_insert_own"
  on public.kova_accounts for insert
  with check (auth.uid() = user_id);

drop policy if exists "kova_accounts_update_own" on public.kova_accounts;
create policy "kova_accounts_update_own"
  on public.kova_accounts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "kova_accounts_delete_own" on public.kova_accounts;
create policy "kova_accounts_delete_own"
  on public.kova_accounts for delete
  using (auth.uid() = user_id);

-- 3. Archives multi-mois par compte
create table if not exists public.kova_archives (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id text not null,
  cycle_key text not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists idx_kova_archives_user_account
  on public.kova_archives (user_id, account_id, cycle_key desc);

alter table public.kova_archives enable row level security;

drop policy if exists "kova_archives_select_own" on public.kova_archives;
create policy "kova_archives_select_own"
  on public.kova_archives for select
  using (auth.uid() = user_id);

drop policy if exists "kova_archives_insert_own" on public.kova_archives;
create policy "kova_archives_insert_own"
  on public.kova_archives for insert
  with check (auth.uid() = user_id);

drop policy if exists "kova_archives_update_own" on public.kova_archives;
create policy "kova_archives_update_own"
  on public.kova_archives for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "kova_archives_delete_own" on public.kova_archives;
create policy "kova_archives_delete_own"
  on public.kova_archives for delete
  using (auth.uid() = user_id);

-- Droits SQL explicites pour le rôle authenticated (la RLS reste active)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.kova_profiles to authenticated;
grant select, insert, update, delete on public.kova_accounts to authenticated;
grant select, insert, update, delete on public.kova_archives to authenticated;

