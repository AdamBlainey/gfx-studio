-- GFX Studio beta invite request status extension.
-- This migration contains no secrets.
-- Apply before enabling the public Request Access endpoint against Supabase.

alter table beta_invites
  drop constraint if exists beta_invites_status_check;

alter table beta_invites
  add constraint beta_invites_status_check
    check (status in ('pending', 'invited', 'accepted', 'revoked', 'expired'));

-- Keep invite administration server/manual only.
-- Do not grant beta_invites read access to anon or authenticated.
grant usage on schema public to service_role;
grant select, insert on table public.beta_invites to service_role;
