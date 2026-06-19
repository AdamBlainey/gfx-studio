# Pass 12A - Supabase Magic Link And Callback

## Summary

This pass implements the minimal Supabase magic-link request and callback/session handling required to prove real browser auth locally. It keeps Project persistence disabled and does not enable wider beta behavior.

The auth shell can now request a magic link through the Supabase browser client, detect an existing Supabase session after callback, show an authenticated state, and send the access token to the existing disabled `/api/projects` route as a server-auth boundary smoke.

## Current State

- `/api/auth/config` exists and returns safe public auth config.
- Auth-required shell appears when `AUTH_REQUIRED=true`.
- Local `.env` smoke passed and is recorded in `PASS_11Z_LOCAL_SUPABASE_AUTH_SMOKE.md`.
- Magic-link handling was deferred until this pass.
- Project persistence routes remain disabled.

## Security Posture

- Public Supabase URL and publishable key can reach browser config.
- `SUPABASE_SECRET_KEY` stays server-only.
- No real environment values are recorded in docs, tests, source, screenshots, commits, or final reports.
- The access token is used only as bearer auth to the GFX Studio server.
- Project persistence remains disabled.
- Client payloads must not provide authoritative ownership such as `owner_user_id`.

## Client Supabase Helper

`supabase-client.js` owns the browser-side auth helper boundary:

- `getAuthConfig()`
- `createBrowserSupabaseClient(config)`
- `requestMagicLink(client, email, redirectTo)`
- `getCurrentSession(client)`
- `getAccessToken(session)`
- `signOut(client)`
- `checkDisabledProjectPersistence(accessToken)`

The helper creates a browser Supabase client only when public auth config is complete. It does not reference or expose `SUPABASE_SECRET_KEY`.

Because the current app has no bundler, the helper dynamically loads Supabase's browser UMD build only when auth is configured.

## Auth Shell Behavior

When `AUTH_REQUIRED=true` and Supabase public config is valid:

- Email input is enabled.
- Send magic link button is enabled.
- Submit normalizes the email.
- Empty email does not call Supabase.
- Supabase `signInWithOtp` is called with an email redirect back to the current URL.
- Success message: `Magic link sent. Check your email.`
- Failure message: `Could not send magic link.`
- Raw error details are not exposed to the user.

When Supabase public config is missing:

- The shell remains safe.
- Email input and magic-link button remain disabled.
- The UI states that authentication is required but Supabase is not configured.

## Callback / Session Handling

On app load in auth-required mode:

- The app initializes the browser Supabase client from public config.
- Supabase handles callback/session detection through its browser client.
- If a session exists, the auth shell shows a signed-in state.
- The signed-in state can continue to the requested Studio surface.
- The signed-in state includes sign out.

The authenticated state does not imply saved account Projects. Exported `.gfxproject.json` remains the keep-work path until persistence is enabled.

## Bearer Token Smoke

When a Supabase session exists, the client calls `/api/projects` with:

```txt
Authorization: Bearer <access token>
```

Expected current result:

- server auth boundary can validate the token when local Supabase env is configured
- response still returns persistence disabled / not implemented
- no Project data is saved
- no raw token is logged or rendered

## Server Route Behavior

Project persistence remains disabled.

Expected route behavior:

- `AUTH_REQUIRED=true` with no token returns `401 auth_required`
- invalid token returns `401 invalid_token`
- valid token passes auth boundary, then returns `501 not_implemented`
- no response returns `SUPABASE_SECRET_KEY`

## Supabase Dashboard Assumptions

Expected local/staging redirect configuration:

- Site URL: `http://localhost:8000`
- Redirect URLs include:
  - `http://localhost:8000`
  - `http://localhost:8000/**`
  - `https://gfx-studio.onrender.com`
  - `https://gfx-studio.onrender.com/**`

Do not alter remote Supabase config in code.

## Manual Local Smoke

Run:

```bash
node --env-file=.env server.js
```

Open:

```txt
http://localhost:8000/?view=designer&session=auth-magic-link&reset=1
```

Smoke checklist:

- auth shell appears
- enter tester email
- send magic link
- click email link
- return to localhost
- signed-in state appears
- server auth boundary status says Project persistence remains disabled
- Continue to Studio renders Designer
- `/api/projects` without token returns `401 auth_required`
- authenticated browser token call returns authenticated-but-disabled persistence state
- sign out returns to auth shell

Do not claim live smoke passed unless it is manually performed.

## What Was Not Implemented

- Project create/save/open persistence
- Invite allowlist database check
- RLS live Project smoke
- Billing or Stripe
- Referral rewards
- Workspaces or teams
- Production asset storage
- Telemetry
- `dash.mixup.live` integration
- OGraf export
- Social comments
- NDI
- WebM/video support
- Multi-output
- FAK assignment
- Landing page changes
- Render config changes

## Next Recommended Pass

12B should be a live local Supabase auth smoke record if Adam completes the full email-link callback flow, or an invite allowlist/RLS implementation plan once real token validation has been proven locally.
