# Pass 11Z - Local Supabase Auth Smoke

## Summary

This pass records Adam's local Supabase auth smoke test for the gated auth shell and safe public auth config route. The smoke confirms that a private local `.env` can configure the auth-required shell without committing secrets, and that `/api/auth/config` exposes only public configuration.

This is documentation only. Magic-link request/callback handling, real bearer-token validation, invite allowlist database checks, RLS smoke, and Project persistence remain pending.

## Local Setup Used

Adam created a local `.env` from `.env.example` and filled it privately from locked Notes.

Environment variable names used:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`
- `AUTH_REQUIRED`
- `BETA_INVITE_REQUIRED`
- `APP_BASE_URL`
- `PUBLIC_APP_ENV`

The local `.env` values were not committed. No real Supabase URL or key values are recorded in this document.

## Commands Used

Server:

```bash
node --env-file=.env server.js
```

Auth config check:

```bash
curl /api/auth/config
```

Browser:

```txt
http://localhost:8000/?view=designer&session=<local-smoke-session>
```

## Observed Results

`/api/auth/config` returned the expected gated local auth posture:

- `authConfigured`: `true`
- `authRequired`: `true`
- `betaInviteRequired`: `false`
- `publicAppEnv`: `local`
- `status`: `auth-required`
- `publicSupabaseUrl`: present, value redacted
- `publicSupabaseKey`: present, value redacted

`SUPABASE_SECRET_KEY` was not present in the response.

The local Designer URL showed the auth-required invite-only shell. The UI correctly stated that magic-link handling is intentionally deferred.

Project persistence remained disabled. No live Project save/open persistence was tested or enabled.

## What Was Not Tested

- Magic-link delivery
- Magic-link callback/session handling
- Real bearer-token validation against Supabase
- Invite allowlist database check
- Supabase RLS live smoke
- Account-owned Project create/save/open persistence
- Cross-user Project isolation
- Production or Render environment configuration

## Security Notes

- No real Supabase URL or key values are recorded here.
- `.env` remains local-only and ignored.
- `SUPABASE_SECRET_KEY` must remain server-only.
- Public URL and publishable key may appear in `/api/auth/config` by design when auth is configured, but the secret key must never appear in browser responses.
- This smoke does not prove persistence safety.

## Next Recommended Pass

12A - Supabase Magic Link Request And Callback.

That pass should implement the smallest safe auth flow for requesting a magic link and handling the callback/session, still without enabling Project persistence until bearer-token validation, invite gating, and RLS smoke have passed.
