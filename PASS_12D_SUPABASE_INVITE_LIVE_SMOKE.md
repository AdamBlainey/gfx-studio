# Pass 12D - Supabase Invite Live Smoke

## Summary

This pass records Adam's live local Supabase invite allowlist smoke after the schema, local environment, service-role key, and narrow invite-table grant were configured outside the repo.

The smoke passed for authenticated invite-gated entry, clean Output routing, Designer text-edit persistence, and the Operator Sequence to Preview to Program to Output loop. Project persistence remains disabled.

No real tester emails, Supabase keys, project refs, magic-link URLs, auth tokens, invite rows, or secret values are recorded here.

## Local Setup Used

Private local setup used env var names only:

- `AUTH_REQUIRED=true`
- `BETA_INVITE_REQUIRED=true`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`

The local `.env` file was not committed. `SUPABASE_SECRET_KEY` must be a server-only Service Role key in local/server-side use and must never be returned to the browser.

## Supabase Setup Observed

The Supabase schema was applied and these public tables existed:

- `beta_invites`
- `projects`

An invite row existed with:

- `status = invited`
- `expires_at = null`

The invite row details and tester email are intentionally redacted.

## Required Invite Table Access

The live smoke required narrow server-side service-role read access to `public.beta_invites`:

```sql
grant usage on schema public to service_role;
grant select on table public.beta_invites to service_role;
```

Do not grant `beta_invites` read access to `anon` or `authenticated`. The app should check invite status from the server using validated Supabase identity and server-only credentials.

## Auth Config Results

Local auth config passed with:

- `authConfigured: true`
- `authRequired: true`
- `betaInviteRequired: true`
- public Supabase URL present, value redacted
- public Supabase publishable key present, value redacted

`SUPABASE_SECRET_KEY` was not present in the config response.

## Route And Gate Results

The following route checks passed:

- `/api/beta-invites/check` without bearer token returned `401`.
- `/api/projects` remained disabled.
- Invited magic-link user passed invite check and reached Home/Gateway.
- Fresh auth / Continue to Studio opened Home.
- Explicit Designer routing passed.
- Explicit Operator routing passed.
- Explicit Output routing passed.

## Surface Results

Authenticated surface smoke passed:

- Designer showed sign-out controls for the authenticated user.
- Operator showed sign-out controls for the authenticated user.
- Output remained chrome-free.
- Output excluded auth, gateway, and sign-out UI.
- Home -> Output routing passed with no gateway flash.
- Designer -> Output routing passed with no gateway flash.
- Operator -> Output routing passed with no gateway flash.
- Program graphic appeared in Output.
- Home -> Open Output preserved Preview and Program state.

## Interaction Regression Checks

The follow-up lifecycle regression checks passed:

- Designer text edit persisted on click-away.
- Designer text edit persisted on Tab.
- Operator plus/add added a graphic to Sequence.
- Sequence item loaded to Preview.
- Preview could be taken to Program.
- Program rendered in Output.

## What Was Not Enabled

This smoke did not enable:

- Project persistence
- Project create/save/open routes
- RLS-backed Project storage smoke
- Invite admin UI
- Referral rewards
- Billing or entitlements
- Render deployment or env changes

## Tester Note

Supabase `/otp` may rate-limit repeated local magic-link smoke attempts. Treat that as a tester/setup caveat, not an app failure.

## Next Recommended Pass

The next persistence-related pass should keep Project persistence disabled until the route can safely use validated Supabase identity, server-side ownership, and RLS-backed storage in a dedicated smoke pass.
