# Pass 14G - Request Access Resend Notification

## Summary

Pass 14G adds an optional server-side email notification when the existing Request Access form records a usable request outcome.

The user-facing Request Access behavior remains unchanged:

- The endpoint still returns the same generic success message for accepted request outcomes.
- Invite status is not revealed.
- Pending request creation and duplicate/existing-row behavior remain generic.
- Resend notification failure does not fail the user request.

## Render Env Vars

Set these only in Render's private environment settings:

```dotenv
ACCESS_REQUEST_NOTIFY_ENABLED=true
ACCESS_REQUEST_NOTIFY_TO=beta@mixup.live
ACCESS_REQUEST_NOTIFY_FROM=GFX Studio <notifications@mixup.live>
RESEND_API_KEY=<server-only Resend API key>
```

`mixup.live` is already verified in Resend. Keep `RESEND_API_KEY` server-only.

The notification subject is:

```text
New GFX Studio access request
```

Do not expose or commit real values.

## Notification Contents

The notification is plain text and includes:

- requester email
- optional name
- optional company/show/use-case context
- submitted timestamp
- `PUBLIC_APP_ENV` when available
- request origin when available from request headers

Example body:

```text
New GFX Studio access request

Email: requester@example.com
Name: Optional Name
Context: Optional company/show/use-case text
Environment: staging
Submitted: 2026-07-09T...

Review the request in Supabase beta_invites / invite requests.
```

The notification does not include bearer tokens, cookies, magic-link URLs, Supabase keys, Resend keys, Project JSON, invite row internals, or approval status.

User-provided name and context fields are normalized to compact single-line text before being included.

## Best-Effort Behavior

Notifications are attempted only when:

- the Request Access payload is valid,
- the existing invite request helper returns a created or duplicate/existing accepted outcome,
- `ACCESS_REQUEST_NOTIFY_ENABLED=true`, and
- all required Resend notification env vars are present.

If notification env vars are missing, the server skips notification and may log a safe info message.

If Resend returns an error or the send throws, the server logs a safe warning and still returns the existing generic Request Access response.

## Files

- `supabase-config.js`
  - adds notification config checks, payload creation, and a Resend `fetch` helper.
- `server.js`
  - calls the notification helper after an accepted Request Access outcome.
- `.env.example`
  - documents placeholder notification env vars.
- `tests/supabase-config.test.js`
  - covers config secrecy, skipped notification, successful payload send, and failure fallback.

## Smoke Steps

1. Deploy with current auth and invite env vars unchanged.
2. Add the Render notification env vars with a verified Resend sender.
3. Open the hosted auth gate signed out.
4. Submit Request Access with email, optional name, and optional context.
5. Confirm the browser still shows the generic success message.
6. Confirm Adam receives the notification email.
7. Confirm the email includes only requester email/name/context/timestamp/environment/origin.
8. Temporarily disable `ACCESS_REQUEST_NOTIFY_ENABLED` or remove a notify env var in a safe test environment and confirm Request Access still succeeds without email.
9. Confirm `/api/auth/config` does not expose `RESEND_API_KEY`, notify recipient, or notify sender.
10. Confirm invited-user magic-link sign-in, Project persistence, and OBS-safe Output remain unchanged.

## Non-Goals

- No approval emails.
- No invite admin UI.
- No Slack or telemetry integration.
- No auth UI redesign.
- No Project persistence behavior change.
- No Pass 15 work.
