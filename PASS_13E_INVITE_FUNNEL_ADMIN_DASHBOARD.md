# Pass 13E — Invite Funnel Admin Dashboard

## Summary

This pass adds a small read-only admin invite funnel endpoint so Adam can quickly answer: "Is there a new pending request?"

It is not product telemetry, workflow analytics, project persistence, invite administration, or a public dashboard.

## Endpoint

```txt
GET /api/admin/invite-funnel
```

Client must send:

```txt
Authorization: Bearer <ADMIN_DASHBOARD_TOKEN>
```

## Required Environment

```txt
ADMIN_DASHBOARD_TOKEN=replace-with-private-admin-token
```

Set this only in private local `.env` or Render environment settings. Do not commit, paste, screenshot, or log real token values.

## Behavior

- Missing `ADMIN_DASHBOARD_TOKEN`: fail closed with a safe server error.
- Missing bearer token: `401`.
- Wrong bearer token: `403`.
- Valid bearer token: query `public.beta_invites` using the server-side Supabase service-role client.
- Project persistence remains disabled.
- No status mutation is performed.

## Response Shape

```json
{
  "ok": true,
  "counts": {
    "pending": 0,
    "invited": 0,
    "accepted": 0,
    "revoked": 0
  },
  "recent": [
    {
      "email": "tester@example.com",
      "name": "Tester Name",
      "context": "Show/use case",
      "status": "pending",
      "created_at": "2026-06-30T10:00:00Z",
      "accepted_at": "2026-06-30T10:01:00Z"
    }
  ]
}
```

The endpoint selects only:

```txt
email,status,notes,created_at,accepted_at
```

Rows are capped and ordered newest first. Optional name/context are derived from the request `notes` field when present.

## Read-Only Boundary

This pass does not add:

- approve actions
- delete actions
- status mutation
- invite emails
- Supabase Auth user mutation
- Project persistence
- workflow event telemetry
- creative-content tracking
- third-party analytics
- `dash.mixup.live` deployment

## Security Posture

- `SUPABASE_SECRET_KEY` stays server-only.
- `ADMIN_DASHBOARD_TOKEN` stays server-only/manual.
- Tester emails/name/context are returned only through the admin-token-protected endpoint.
- The endpoint does not expose cookies, magic-link URLs, Supabase keys, environment values, invite rows beyond the safe shape, or project data.
- `/api/beta-invites/check` remains bearer-token protected.
- `/api/projects` remains disabled/protected.

## Local Smoke

Start local server:

```bash
node --env-file=.env server.js
```

Missing token:

```bash
curl -i http://localhost:8000/api/admin/invite-funnel
```

Expected: `401`.

Wrong token:

```bash
curl -i -H "Authorization: Bearer wrong" http://localhost:8000/api/admin/invite-funnel
```

Expected: `403`.

Valid token:

```bash
curl -i -H "Authorization: Bearer $ADMIN_DASHBOARD_TOKEN" http://localhost:8000/api/admin/invite-funnel
```

Expected: `200` with `counts` and safe `recent` rows.

## Hosted Smoke

Set `ADMIN_DASHBOARD_TOKEN` privately in Render, wait for deploy/restart if needed, then run the same curl checks against:

```txt
https://gfx-studio.onrender.com/api/admin/invite-funnel
```

Do not paste token values, tester emails, screenshots, cookies, magic-link URLs, or Supabase keys into chat/docs/logs.

## Final Recommendation

Keep this endpoint as an operator/admin convenience for the private-preview invite funnel. If this grows into `dash.mixup.live`, design a proper admin auth and privacy boundary first.
