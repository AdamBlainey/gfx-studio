# Pass 12F - Render Invite Gate Live Smoke

## Summary

This pass records the hosted Render invite-gate smoke after the staging service was temporarily and explicitly configured to deploy the invite-gated Supabase branch.

The hosted smoke passed for auth config, invite shell, invited magic-link entry, authenticated Home/Gateway access, clean Output routing, Program rendering, and `.gfxproject.json` export. Project persistence remains disabled and is not publicly exposed.

No real Render env values, Supabase keys, project refs, tester emails, cookies, auth tokens, magic-link URLs, invite rows, or screenshots are recorded here.

## Render Configuration Used

Render env vars were added privately:

- `AUTH_REQUIRED=true`
- `BETA_INVITE_REQUIRED=true`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`

`SUPABASE_SECRET_KEY` remained server-only. It was not returned by `/api/auth/config`.

## Hosted Auth Config Results

Hosted `/api/auth/config` returned:

- `authConfigured: true`
- `authRequired: true`
- `betaInviteRequired: true`

Hosted `/api/auth/config` did not expose `SUPABASE_SECRET_KEY`.

## Hosted Route Results

The hosted routing and gate checks passed:

- Unauthenticated app route showed the Supabase auth/invite shell.
- Invited tester could request a magic link.
- Callback returned to the Render URL.
- Invited signed-in tester reached Home/Gateway.
- `/api/beta-invites/check` without bearer token returned `401`.
- `/api/projects` without bearer token returned `401 auth_required`.

The signed-in persistence-disabled UI was not visually found or checked. Project persistence remains disabled by code and docs.

## Hosted Surface Results

The hosted surface smoke passed:

- Designer showed sign-out controls.
- Operator showed sign-out controls.
- Output remained chrome-free.
- Home -> Output worked.
- Designer -> Output worked.
- Operator -> Output worked.
- Program graphic appeared in Output.
- `.gfxproject.json` export worked.

## Staging Host Caveat

Render cold-start or compile pages may appear before the app loads. Treat this as expected staging-host behavior, not an app failure.

## What Was Not Enabled

This smoke did not enable:

- Project persistence
- Account-owned Project save/open routes
- Production asset storage
- Billing or entitlements
- Public self-serve signup
- Render production deployment

## Current Recommendation

Keep the hosted invite gate scoped as controlled beta access. Keep `.gfxproject.json` export as the keep-work path until account-owned Project persistence is implemented and smoked separately.
