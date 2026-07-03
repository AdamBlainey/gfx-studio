# Pass 12B - Supabase Auth UX Smoke Polish

## Summary

This pass records Adam's live local magic-link smoke result and improves the authenticated local UX by sending users to Home after auth and adding a reachable sign-out control inside the app shell. Project persistence remains disabled.

No real Supabase values are recorded. No Project create/save/open persistence is enabled.

## Live Smoke Result From Adam

Adam performed live local smoke with private `.env` values:

- Auth shell appeared.
- Tester email was entered.
- Send magic link was clicked.
- `Magic link sent. Check your email.` appeared.
- Email link opened.
- Link returned to localhost.
- Signed-in state appeared and an auth session existed.
- Continue to Studio worked.
- Designer loaded.
- No secret key exposure was reported.
- Project persistence remained disabled.

## Follow-Up Issues Found

- Continue should default to Home, not Designer.
- Sign out should be reachable after entering Studio.
- Auth boundary / persistence-disabled status should be clearer where practical.

## Post-Auth Destination Behavior

After authentication, Continue to Studio now defaults to Home/Gateway instead of continuing into the originally requested surface.

Rules:

- Preserve the current session id when available.
- Remove stale `reset=1` through existing route URL building.
- Use Home/Gateway because it is the product entry surface and preserves Show import/export messaging.
- Do not change direct surface routing when auth is disabled.

## Authenticated App Sign-Out Control

When auth is required and a Supabase session exists, the authenticated app shell adds a compact signed-in / sign-out area to Designer and Operator topbars after the user continues into Studio.

Behavior:

- Shows the authenticated email when available.
- Provides a Sign out button.
- Sign out calls Supabase `signOut`.
- Sign out clears the local Supabase session.
- Sign out returns to the auth shell.
- Output remains chrome-free and does not receive auth UI.

## Auth Boundary Status

The signed-in auth shell keeps the status line:

```txt
Server auth boundary passed. Project persistence is still disabled.
```

If the boundary cannot be confirmed, the copy still says signed in and Project persistence is disabled.

## Preserved Public Preview Behavior

When `AUTH_REQUIRED=false`:

- App behavior is unchanged.
- No auth shell appears.
- No sign-out control appears.
- Designer, Operator, and Output routing remain unchanged.

When `AUTH_REQUIRED=true`:

- Unauthenticated users see the auth shell.
- Authenticated users can continue to Home.
- Authenticated Designer and Operator surfaces show a sign-out control.
- Output remains UI-free.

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

## Manual Local Smoke

Run:

```bash
node --env-file=.env server.js
```

Open:

```txt
http://localhost:8000/?view=designer&session=auth-magic-link&reset=1
```

Smoke:

- auth shell appears
- enter tester email
- send magic link
- click email link
- return to localhost
- signed-in state appears
- Continue to Studio opens Home/Gateway
- Designer and Operator show sign out after entering those surfaces
- Output remains chrome-free
- sign out returns to auth shell
- Project persistence remains disabled

## Next Recommended Pass

Plan and implement invite allowlist database checks, then run real Supabase RLS smoke before enabling any Project persistence route.
