# Pass 11Y - Supabase JWT Validation And Invite Gate

## Summary

This pass defines and scaffolds the secure Supabase authentication boundary required before account-owned Project persistence can be enabled. The immediate goal is to validate authenticated Supabase users server-side, design the invite allowlist check, and prevent any route from trusting client-supplied ownership.

Project persistence remains disabled until authentication, invite gating, and Supabase RLS have been tested against a real Supabase project. This pass does not implement full Project create/save/open persistence.

## Product Thesis

Canva for editing. Deko for operating.

GFX Studio's beta access layer should make trusted preview and a wider beta manageable without pretending the app is production SaaS. The product should keep export-to-keep honesty until durable account-owned storage is deliberately enabled.

## Current Doctrine

- Designer creates and edits saved graphics.
- Designer decides what is included in a show.
- Operator sequences and operates graphics.
- Output renders Program only.
- Designer edits must not leak into Operator Preview, Program, or Output.
- Operator Preview and Program are snapshots/runtime instances, not live references to Designer state.
- GFX Studio's internal editable model is the source of truth.
- Current `.gfxproject.json` is the internal GFX Studio Project format, not OGraf.
- OGraf remains a future adapter/export-import compatibility layer.

## Current State

- Supabase scaffold exists.
- `@supabase/supabase-js` is installed.
- `.env.example` exists with placeholders only.
- Supabase schema draft exists for `beta_invites` and `projects`.
- `supabase-config.js` exists.
- `/api/auth/config` returns safe public config.
- Project and invite persistence routes are disabled stubs.
- Client auth shell is gated behind `AUTH_REQUIRED=true`.
- Public preview remains unchanged by default.
- No real secrets are committed.
- The browser never receives `SUPABASE_SECRET_KEY`.
- Live Supabase testing has not yet been performed.

## Auth Validation Design

Browser flow:

- Supabase client signs the user in later through magic link/passwordless auth.
- Browser receives a Supabase session/access token from the Supabase client.
- Browser calls GFX Studio server APIs with `Authorization: Bearer <supabase access token>`.

Server flow:

- Extract the bearer token.
- Validate the token server-side through a Supabase-supported API.
- Resolve authenticated user id and email.
- Never accept `owner_user_id` from the client as authority.
- Use the authenticated Supabase user id for Project ownership.
- Check invite allowlist before allowing beta-gated app/project routes.

Important rule: do not manually decode JWTs without verification. If supported Supabase validation is unavailable or unclear, keep the affected routes disabled and document the next step instead of adding fake security.

## Validation Approach

Recommended first pass: use Supabase's supported `auth.getUser(token)` style validation through a server-side Supabase client.

Why:

- It is simple.
- It avoids homegrown JWT parsing.
- It asks Supabase to validate the token and return the canonical user.
- It is easier to test locally with dependency injection and mocks.

Later option: JWKS-based verification could reduce round trips or support a more specialized runtime, but it is easier to get wrong and should wait until there is a concrete performance or deployment reason.

## Server Auth Helper Boundary

The server helper should provide these boundaries:

- `getBearerToken(req)` extracts only a valid `Authorization: Bearer ...` token.
- `getAuthContext(req)` validates the bearer token and returns a small safe user object.
- Failure shapes are explicit and do not include raw tokens or Supabase sessions.
- Missing Supabase environment fails safe.
- The server never logs tokens.
- Public config never returns server-only secret keys.

Expected success shape:

```js
{
  ok: true,
  user: {
    id,
    email
  }
}
```

Expected failure shape:

```js
{
  ok: false,
  status: 401,
  code: "auth_required",
  message: "Authentication required."
}
```

## Invite Allowlist Design

Table: `beta_invites`.

Allowed:

- Invite row exists for the authenticated user's normalized email.
- Status is `invited` or `accepted`.
- Invite is not expired.

Blocked:

- No row.
- Email mismatch.
- Revoked or expired status.
- Expired timestamp.

Accept behavior:

- On first valid auth, server may mark the invite `accepted` and set `accepted_at`.
- Do not implement referral rewards in this pass.
- Do not expose the full invite list to the client.
- Invite administration remains server-only/manual for now.

Potential route: `POST /api/beta-invites/check`.

The route should use the email from the validated Supabase user. It must not trust a client-supplied email for authenticated allowlist decisions. If an unauthenticated precheck is needed later, it should be limited and non-enumerating.

Allowed response:

```js
{
  "allowed": true
}
```

Blocked response:

```js
{
  "allowed": false,
  "code": "invite_required"
}
```

## Disabled Route Boundary

Project persistence remains disabled. The route boundary should distinguish:

- auth disabled / public preview mode
- auth required but Supabase not configured
- authenticated route missing token
- authenticated route has invalid token
- authenticated user present but feature not implemented
- invite required later

Current safe behavior:

- `/api/projects` with `AUTH_REQUIRED=false` returns a disabled public-preview response.
- `/api/projects` with `AUTH_REQUIRED=true` requires validated auth first, then still returns persistence disabled/not implemented.
- `/api/beta-invites/check` follows the same fail-closed boundary while the invite check is not connected to Supabase data.

Do not enable actual project persistence until auth validation, invite checks, and RLS smoke tests are solid.

## Project Ownership Boundary

Project ownership must come from the authenticated Supabase user id. The client may send Project JSON, Project names, and intended actions later, but it must not be allowed to choose authoritative ownership.

Server-side Project operations later should:

- read the authenticated user id from `getAuthContext`
- write `owner_user_id` from that authenticated identity
- query by authenticated user id
- rely on Supabase RLS as a second guard
- reject or ignore any client-supplied `owner_user_id`

## Testing Direction

Tests should not require real Supabase network calls. Use dependency injection and mocks for validation.

Coverage needed:

- bearer token extraction
- missing/malformed token failures
- safe missing-config failures
- mocked successful validation
- mocked failed validation
- no raw token returned
- no server secret in public config
- invite email normalization
- invited/accepted statuses allowed
- revoked/expired/mismatch statuses blocked
- project route stubs remain disabled
- auth-required project stubs reject no-token requests
- route/source docs do not trust `owner_user_id`

## Secret Safety

Never commit, print, log, screenshot, or return real Supabase keys.

Allowed names only:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`

The browser can receive public URL and publishable key only when public config is complete. The browser must never receive `SUPABASE_SECRET_KEY`.

## Smoke Direction

Before enabling persistence:

- `/api/auth/config` returns only public auth config.
- Missing Supabase env keeps public preview safe when auth is disabled.
- `AUTH_REQUIRED=true` without Supabase config shows safe auth-not-configured state.
- `AUTH_REQUIRED=true` rejects project routes without bearer token.
- Malformed bearer tokens are rejected.
- Mocked/local validation can pass through to disabled persistence response.
- No project data is saved.
- Output remains Program-only.

Later live Supabase smoke:

- magic-link session produces an access token
- server validates access token
- invite allowlist uses authenticated email
- non-invited user is blocked
- Project routes use authenticated user id and RLS
- cross-user Project reads/writes fail

## What Not To Implement Yet

Do not implement:

- full project create/save/open persistence
- insecure fake auth
- client-owned `owner_user_id`
- billing or Stripe
- referral rewards
- workspaces or teams
- production asset storage
- telemetry instrumentation
- `dash.mixup.live` integration
- OGraf export
- social comments
- NDI
- WebM/video support
- multi-output
- FAK assignment
- mobile layout
- landing page changes
- Render config changes

## Recommended Next Pass

1. Configure a local Supabase project with non-committed environment values.
2. Smoke magic-link sign-in locally.
3. Confirm server `auth.getUser(token)` validates a real token.
4. Connect invite check to `beta_invites` through trusted server logic.
5. Verify invite behavior without email enumeration.
6. Run RLS smoke against `projects`.
7. Only then implement minimal account-owned Project persistence routes.

## Risks And Open Questions

- Exact hosted deployment env naming and secret management still need a Render-specific pass.
- Live Supabase token validation has not been tested yet.
- Invite acceptance behavior needs product decision: manual acceptance vs mark accepted on first valid login.
- Wider beta may require durable Project persistence sooner than export-to-keep can support.
- Session URLs are not security boundaries and should not be treated as private workspaces.

## Final Recommendation

Keep the current Supabase spike gated and conservative. Use server-side Supabase token validation as the first real auth boundary, design invite checks around authenticated email, and keep Project persistence disabled until real token validation, invite checks, and RLS have passed live smoke. This preserves trusted-preview safety without pretending the app has production-ready accounts or storage.
