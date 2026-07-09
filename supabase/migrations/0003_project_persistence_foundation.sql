-- Pass 14B: account-owned Project persistence foundation.
-- This migration aligns the early auth/projects scaffold without adding Output tokens.

create extension if not exists pgcrypto;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  project_json jsonb not null,
  schema_version integer not null default 1,
  source text not null default 'created',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_opened_at timestamptz null,
  archived_at timestamptz null,
  document_bytes integer null
);

alter table public.projects
  add column if not exists owner_user_id uuid references auth.users(id) on delete cascade,
  add column if not exists name text,
  add column if not exists project_json jsonb,
  add column if not exists schema_version integer default 1,
  add column if not exists source text default 'created',
  add column if not exists created_at timestamptz default now(),
  add column if not exists updated_at timestamptz default now(),
  add column if not exists last_opened_at timestamptz null,
  add column if not exists archived_at timestamptz null,
  add column if not exists document_bytes integer null;

alter table public.projects
  alter column owner_user_id set not null,
  alter column name set not null,
  alter column project_json set not null,
  alter column schema_version type integer using coalesce(nullif(regexp_replace(schema_version::text, '[^0-9]', '', 'g'), '')::integer, 1),
  alter column schema_version set default 1,
  alter column schema_version set not null,
  alter column source set default 'created',
  alter column source set not null,
  alter column created_at set default now(),
  alter column created_at set not null,
  alter column updated_at set default now(),
  alter column updated_at set not null;

alter table public.projects
  drop constraint if exists projects_source_check,
  add constraint projects_source_check
    check (source in ('created', 'imported', 'duplicated', 'unknown'));

alter table public.projects
  drop constraint if exists projects_name_not_empty_check,
  add constraint projects_name_not_empty_check
    check (length(btrim(name)) > 0);

alter table public.projects
  drop constraint if exists projects_document_bytes_check,
  add constraint projects_document_bytes_check
    check (document_bytes is null or document_bytes <= 5242880);

create index if not exists projects_owner_archive_updated_idx
  on public.projects (owner_user_id, archived_at, updated_at desc);

create index if not exists projects_owner_last_opened_idx
  on public.projects (owner_user_id, last_opened_at desc);

alter table public.projects enable row level security;

drop policy if exists "projects_select_own" on public.projects;
create policy "projects_select_own"
  on public.projects
  for select
  to authenticated
  using (owner_user_id = auth.uid());

drop policy if exists "projects_insert_own" on public.projects;
create policy "projects_insert_own"
  on public.projects
  for insert
  to authenticated
  with check (owner_user_id = auth.uid());

drop policy if exists "projects_update_own" on public.projects;
create policy "projects_update_own"
  on public.projects
  for update
  to authenticated
  using (owner_user_id = auth.uid())
  with check (owner_user_id = auth.uid());

drop policy if exists "projects_delete_own" on public.projects;
create policy "projects_delete_own"
  on public.projects
  for delete
  to authenticated
  using (owner_user_id = auth.uid());

-- Grants make the projects table visible to PostgREST/Supabase clients.
-- RLS still restricts authenticated users to their own rows, and service_role
-- must remain server-only because it bypasses RLS.
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.projects to service_role;

grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.projects to authenticated;

notify pgrst, 'reload schema';
