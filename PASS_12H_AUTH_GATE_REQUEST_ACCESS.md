# Pass 12H - Auth Gate Brand And Request Access

## Summary

This pass implements the first branded private-preview auth gate and first-party Request Access flow.

The auth gate now feels closer to GFX Studio / MixUp: black background, white text, subtle dark panel, and clear private-preview positioning. Invited users keep the existing Supabase magic-link sign-in flow. Unapproved visitors can submit a narrow, non-enumerating access request from the same gate.

Project persistence remains disabled.

## What Changed

- Auth gate title changed to `GFX Studio Private Preview`.
- Sign-in helper says `Sign in with your invited email.`
- Auth gate uses a black MixUp-style background and dark card treatment.
- Request Access form was added below the sign-in form.
- Server route `POST /api/beta-invites/request` was added.
- Request helper creates `pending` invite requests only.
- A Supabase migration adds `pending` to the allowed `beta_invites.status` values.

## Request Access Behavior

Request fields:

- `email`: required
- `name`: optional
- `company`, `show`, or `use case`: optional lightweight context

The endpoint is unauthenticated but narrow. It normalizes email server-side, validates a basic email shape, and applies a small request body limit.

For valid requests it returns the same generic success response for new requests, duplicate pending requests, invited emails, accepted emails, revoked emails, and other existing row states:

```json
{
  "ok": true,
  "message": "Request received. If approved, you’ll be able to sign in with this email."
}
```

## Security / Privacy Boundaries

- The endpoint never approves users.
- The endpoint never accepts client-supplied `status`, `accepted_at`, `expires_at`, or privileged invite fields.
- The endpoint never returns invite status.
- Duplicate rows are treated as generic success.
- `pending` does not grant access.
- `revoked` does not grant access.
- `invited` and `accepted` remain the only access-granting statuses.
- `expires_at` continues to be respected for access-granting statuses.
- `beta_invites` remains server-side/service-role only.
- Service role needs insert access for request creation:
  - `grant usage on schema public to service_role;`
  - `grant select, insert on table public.beta_invites to service_role;`
- Do not grant `beta_invites` read access to `anon` or `authenticated`.
- No invite list, invite row, tester email, token, cookie, Supabase key, magic-link URL, or project ref should be exposed.

## Manual Approval Flow

1. Visitor submits Request Access.
2. Server inserts a `pending` row if the email is new.
3. Duplicate or existing rows still receive the same generic success response.
4. Adam reviews pending requests in Supabase.
5. Adam manually changes an approved row to `invited`.
6. Approved user returns to the hosted gate and signs in with magic link.

## Smoke Expectations

- Invited users can still request magic links and sign in.
- Non-invited users can submit Request Access.
- New request creates `pending` without granting access.
- Duplicate request returns generic success.
- Pending user cannot pass invite gate.
- Revoked user cannot pass invite gate.
- Invited and accepted users can pass invite gate.
- `/api/beta-invites/check` without bearer token remains `401`.
- `/api/projects` remains disabled.
- Output remains chrome-free.
- `.gfxproject.json` export remains the keep-work path.

## Non-Goals

This pass does not implement:

- Project persistence
- Admin approval UI
- Telemetry
- Billing or entitlements
- Referral rewards
- Production storage
- Public self-serve signup
- Landing page changes

## Notes

The migration must be applied before the Request Access route can create `pending` rows in a real Supabase environment. If the route returns generic success but no row appears, verify that service role has `insert` on `public.beta_invites`; safe server warnings should report insert failures without logging request emails or secrets.
