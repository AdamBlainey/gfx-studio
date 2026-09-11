# Dekorum Phase 3 Hostname Readiness Closeout

## Outcome

Dekorum Phase 3 is closed as an application-readiness pass. The application is prepared to recognize both exact production origins while the existing hostname remains canonical:

```text
Current and authoritative: https://gfxstudio.mixup.live
Planned and unconfigured:  https://dekorum.mixup.live
```

This closeout does not activate the planned hostname and does not execute any step in `DEKORUM_HOSTNAME_CUTOVER.md`.

## Git checkpoints

- Starting baseline: `5161754a93cc9c15aeaf1fdb75c9100c6c173da0`
- Implementation branch: `feature/dekorum-hostname-readiness`
- Implementation commit: `74de09e3100ed8abf9c668230cf60d23f1d9d967` — `Prepare Dekorum hostname readiness`
- Main merge commit: `1b13b11d2719be3a1b8323ad689ca8ce1c369529` — `Merge Dekorum hostname readiness`
- Final implementation verification: 574/574 tests passing, syntax checks for all changed JavaScript files, and clean diff checks before commit and push

The feature branch was retained. Dependencies, lockfiles, migrations, workflows, deployment configuration, Project schemas, portable formats, browser-storage identifiers, and the protected archive were unchanged. `.env.example` received comments only; no real environment value changed.

## Implemented readiness

- The current production origin, planned production origin, direct Render origin, and existing loopback origins use one explicit application-origin policy.
- Production origins require exact HTTPS matching. Unsupported and deceptive hosts, HTTP production origins, credentials, paths, queries, fragments, and malformed configured values fail validation.
- `APP_BASE_URL` remains the single authoritative base setting. Its hosted default remains the current hostname, while the planned hostname is accepted only when explicitly selected during a later authorized cutover.
- `/api/auth/config` exposes the validated public base without server secrets, and browser bootstrap validates that base before protected authoring can open.
- Application-generated magic-link targets and surface URLs honor the validated base without copying authentication fragments or rewriting session and Project identities.
- Request Access accepts approved exact origins and treats the approved request origin as metadata only. Origin does not grant authentication, entitlement, ownership, or admin access.
- Session-event CORS no longer uses a wildcard. It returns an exact approved Origin, omits CORS for same-origin requests without an Origin header, and rejects unsupported origins.
- Arbitrary `X-Forwarded-Host` and `X-Forwarded-Proto` headers do not override application-origin selection.
- Output remains unauthenticated, chromeless, render-only, Program-only, and free of hostname redirects.

## Production readiness smoke — September 11, 2026

The existing `https://gfxstudio.mixup.live` hostname passed the focused smoke after the automatic deployment:

- `/api/health` returned HTTP 200 with `ok: true`.
- `/api/auth/config` returned HTTP 200 and continued to report `publicAppBaseUrl: "https://gfxstudio.mixup.live"`, with authentication and beta-invite enforcement still enabled.
- Served `origin-policy.js` contained the planned exact-origin readiness policy.
- Served `server.js` contained the exact session-event CORS response and no wildcard CORS value.
- Gateway and Output returned HTTP 200 without a `Location` redirect.
- The local-authority diagnostics endpoint returned 404 on production.
- The existing signed-in Home session remained available.
- An existing saved Show opened read-only in Designer with **Saved** status and without Temporary mode.
- Operator opened the same account-owned Show, retained Sequence, and generated current-host navigation links.
- Development Debug and Local Authority Diagnostics were absent in production.
- Direct Output remained chromeless and contained no authoring, account, control, or diagnostic UI.
- The browser console contained no warnings or errors.
- The browser returned to authenticated Home after the smoke.

The smoke made no Designer edit, Save request, Sequence mutation, Request Access submission, sign-out, email request, or durable Project write. The exact deployed Git hash is not published by a trustworthy revision endpoint, but the served Phase 3 source markers and behavior demonstrated that the readiness implementation was active.

## Browser transition boundary

Supabase browser authentication and browser storage remain origin-scoped. A later visit to `dekorum.mixup.live` may require a fresh sign-in. Account-owned Projects remain server-owned and become available after authentication. Temporary `gfxStudio:` browser caches do not transfer between origins, so users must export any Temporary Show they need to retain before changing hosts.

No token bridge, storage migration, cache copying, hidden handoff page, Project rewrite, session-identifier rewrite, or portable-format migration was implemented.

## Remaining external cutover

The planned hostname still requires separately authorized Render custom-domain, Cloudflare DNS, certificate, Supabase redirect/callback, email-link, and production environment work. New-host health, authentication, Request Access, Project Save/reopen, live workflow, and browser-source smoke cannot be performed truthfully until those external prerequisites exist.

Use `DEKORUM_HOSTNAME_CUTOVER.md` for the required order, verification matrix, and rollback. Keep `gfxstudio.mixup.live` and its existing Output URLs operational throughout the later cutover. No redirect policy has been activated or scheduled.
