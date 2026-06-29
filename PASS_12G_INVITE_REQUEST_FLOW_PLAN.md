# Pass 12G - Invite Request Flow Plan

## Summary

This pass plans a first-party invite request flow for the hosted GFX Studio auth gate.

The current Render invite gate has been live-smoked: invited users can sign in through Supabase magic link, reach Home/Gateway, operate Designer/Operator/Output, and keep work through `.gfxproject.json` export. Project persistence remains disabled.

The next product step is to let unapproved visitors request access from the hosted gate without weakening access control or exposing invite status.

This is planning only. It does not implement product code, schema changes, Render env changes, telemetry, or Project persistence.

## Product Flow

Desired flow:

1. MixUp landing page CTA can return to language such as `Enter Studio Preview` or `Open Studio Preview`.
2. CTA opens the Render app.
3. Render app shows the GFX Studio auth/invite gate.
4. Approved users enter their invited email, receive a magic link, and continue to Home.
5. Unapproved users click `Request access` from the auth gate.
6. Request access collects an email and optional lightweight context.
7. Server records the request as pending in `beta_invites` or a closely related table.
8. Adam manually approves by changing status to `invited`.
9. Approved user returns later and signs in through the same auth gate.
10. Project persistence remains disabled.

## Proposed Schema / Data Model

Prefer using the existing `beta_invites.status` field if it can support the workflow cleanly.

Recommended statuses:

- `pending`: requested access, not approved.
- `invited`: approved and allowed through the invite gate.
- `accepted`: approved and has successfully entered.
- `revoked`: blocked.

Gate behavior:

- `invited` and `accepted` grant access.
- `pending` does not grant access.
- `revoked` does not grant access.
- `expires_at` continues to be respected when present.

Possible future fields:

- `requested_name`
- `requested_context`
- `requested_at`
- `updated_at`

Keep request fields lightweight. Do not collect creative content, Project data, show files, or private production details.

## Request Access Form

Recommended fields:

- `email`: required
- `name`: optional
- `company`, `show`, or `use_case`: optional and lightweight

The form should not require Supabase auth. It should live inside the unauthenticated auth gate.

Suggested copy:

- Gate title: `GFX Studio Private Preview`
- Sign-in helper: `Sign in with your invited email.`
- Request access link/button: `Request access`
- Success: `Request received. If approved, you'll be able to sign in with this email.`
- Blocked/unapproved signed-in copy: generic and non-enumerating

## Endpoint Behavior

Potential endpoint:

`POST /api/beta-invites/request`

Allowed behavior:

- Accept unauthenticated request payload.
- Normalize email server-side.
- Validate basic email shape and small payload sizes.
- Create a `pending` request if no existing invite row exists.
- Optionally update safe request metadata for an existing pending row.
- Return the same generic success response for new, duplicate, existing invited, accepted, revoked, and pending emails.

Forbidden behavior:

- Never approve users.
- Never accept client-supplied status.
- Never return invite status.
- Never say whether an email is already invited, pending, revoked, accepted, or absent.
- Never expose invite list, invite rows, tester emails, tokens, Supabase keys, magic links, cookies, or project refs.
- Never grant Project persistence.

Generic response:

```json
{
  "ok": true,
  "message": "Request received. If approved, you'll be able to sign in with this email."
}
```

## Security / Privacy Guardrails

- Request access endpoint is unauthenticated but narrow.
- Server normalizes and validates email.
- Server controls status and approval state.
- Client payload cannot set `status`, `accepted_at`, `expires_at`, or privileged fields.
- Response is non-enumerating.
- `beta_invites` remains readable only through server-side service-role access.
- Do not grant `beta_invites` read access to `anon` or `authenticated`.
- Do not expose real invite data to browser code.
- Keep Project persistence disabled.
- Consider basic anti-abuse guardrails:
  - payload size limits
  - email shape validation
  - generic success responses
  - simple per-IP or per-email cooldown if it fits the current server shape
  - logging only safe event metadata, never raw tokens or secrets

## Manual Approval Flow In Supabase

Initial manual flow:

1. Visitor submits request access form.
2. Server records or preserves a `pending` row.
3. Adam reviews pending rows inside Supabase.
4. Adam manually changes status to `invited` for approved testers.
5. Approved tester returns to the same hosted gate.
6. Tester enters approved email, receives magic link, and passes invite check.

Manual approval should not require a GFX Studio admin UI in this pass.

## Landing CTA Direction

Current landing CTA was changed to request invite by email, but the better product funnel is likely:

- Landing CTA: `Enter Studio Preview` or `Open Studio Preview`
- Hosted auth gate: sign-in for invited users plus `Request access`

This keeps the product funnel first-party and lets the same gate handle both approved entry and new requests.

## Future Implementation Smoke Checklist

- [ ] Landing CTA opens Render auth gate.
- [ ] Invited user can still sign in.
- [ ] Non-invited user can request access.
- [ ] Request creates or updates a pending row without granting access.
- [ ] Duplicate request returns generic success.
- [ ] Revoked email does not receive access.
- [ ] Pending email does not receive access.
- [ ] Approving pending -> invited allows sign-in.
- [ ] Request endpoint does not reveal invite status.
- [ ] Request endpoint does not accept client-supplied status.
- [ ] Request endpoint normalizes email server-side.
- [ ] Request endpoint applies payload size validation.
- [ ] `/api/beta-invites/check` without bearer token remains `401`.
- [ ] `/api/projects` remains disabled.
- [ ] Output remains chrome-free.
- [ ] No secrets, tester emails, project refs, invite rows, tokens, cookies, or magic-link URLs appear in docs, tests, logs, or screenshots.

## Non-Goals

Do not implement in this pass:

- Product code changes
- Supabase schema migration
- Render env changes
- Project persistence
- Telemetry
- Admin approval UI
- Referral rewards
- Billing or entitlements
- Public self-serve signup
- Project storage
- Asset storage
- Landing page changes

## Final Recommendation

Implement the invite request flow as a small, non-enumerating server endpoint plus a lightweight auth-gate form in a future pass.

Use `beta_invites.status = pending` if the current schema supports it cleanly. Keep approval manual in Supabase for now. Keep invited/accepted as the only access-granting statuses. Keep `.gfxproject.json` export as the keep-work path until Project persistence is explicitly implemented and smoked.
