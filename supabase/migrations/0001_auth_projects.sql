-- GFX Studio Supabase schema draft for manual review.
-- Apply through the Supabase SQL editor or migrations only after reviewing
-- policies against real tester-data requirements.
-- This file contains no secrets.

create table if not exists beta_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  status text not null default 'invited',
  invited_by_user_id uuid null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz null,
  expires_at timestamptz null,
  notes text null,
  constraint beta_invites_status_check
    check (status in ('invited', 'accepted', 'revoked', 'expired'))
);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  project_json jsonb not null,
  schema_version text not null,
  source text not null default 'created',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_opened_at timestamptz null,
  archived_at timestamptz null,
  constraint projects_source_check
    check (source in ('created', 'imported', 'duplicated', 'unknown')),
  constraint projects_name_not_empty
    check (length(trim(name)) > 0)
);

create index if not exists projects_owner_user_id_idx
  on projects (owner_user_id);

create index if not exists projects_updated_at_idx
  on projects (updated_at);

create index if not exists projects_archived_at_idx
  on projects (archived_at);

create index if not exists projects_owner_archived_updated_idx
  on projects (owner_user_id, archived_at, updated_at desc);

alter table beta_invites enable row level security;
alter table projects enable row level security;

-- Invite administration should remain server/admin-only for the first beta.
-- Do not add a broad client SELECT policy on beta_invites.
-- A future invite-check endpoint can submit an email/code to trusted server logic.

create policy "projects_select_own"
on projects
for select
to authenticated
using (owner_user_id = auth.uid());

create policy "projects_insert_own"
on projects
for insert
to authenticated
with check (owner_user_id = auth.uid());

create policy "projects_update_own"
on projects
for update
to authenticated
using (owner_user_id = auth.uid())
with check (owner_user_id = auth.uid());

-- Prefer soft archive in app behavior first. Keep delete policy narrow if
-- hard delete is enabled during the beta.
create policy "projects_delete_own"
on projects
for delete
to authenticated
using (owner_user_id = auth.uid());
