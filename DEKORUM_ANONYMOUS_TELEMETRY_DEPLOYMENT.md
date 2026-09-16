# Dekorum Anonymous Reopen Telemetry Deployment

## Status

The anonymous reopen telemetry foundation is implemented and locally verified on its feature branch and remains undeployed. No Cloudflare Worker, D1 database, DNS record, custom route, secret, cron, production ingestion, production consent smoke, or dashboard section has been created by this pass.

The intended ingestion endpoint is `https://telemetry.dekorum.mixup.live/v1/reopen`. The protected aggregate endpoint is `https://telemetry.dekorum.mixup.live/v1/metrics`.

## Consent and Settings

Telemetry is explicit opt-in and off by default. After an authenticated user reaches Home in an eligible canonical production document with no stored decision, a non-modal toast says:

> Dekorum is an early preview. We’d really appreciate you sharing anonymous usage data to help us improve the app experience.

It provides equal keyboard-operable actions: **Share anonymous usage** and **Not now**.

The disclosure is:

> Shares only an anonymous installation ID, app version, build, and free tier. It does not share your identity, Shows, graphics, Projects, sessions, or Output activity.

Ignoring the toast does not grant consent. **Not now** dismisses the introductory prompt, stores an off decision, creates no UUID, and prevents repeated prompting. Clearing browser storage may naturally reset that decision.

An authenticated eligible authoring document also provides a compact **Privacy settings** control containing **Share anonymous usage data**. It reflects stored consent, can enable sharing after **Not now**, and can disable sharing later. Enabling generates a UUID only after that explicit action and immediately attempts the document's one allowed report. Disabling prevents future reports and removes the locally stored UUID. It does not claim to remove previously aggregated server data. Re-enabling after deletion generates a new UUID without showing the introductory toast again.

No consent or Settings UI appears in Output. The toast is also absent from localhost, the compatibility hostname, Render, previews, embedded frames, authentication gates, Magic Link confirmation, Request Access, and signed-out states.

## Local browser storage

Only consent state, introductory-prompt dismissal, and the random UUID v4 installation ID while consent is enabled use the dedicated `dekorumTelemetry:` namespace. The UUID is generated with `crypto.randomUUID()`, validated before reuse, and removed if malformed or disabled. It is never placed in a URL, log, diagnostic event, DOM attribute, Project, session, or error message. Browser storage is origin-scoped, so no UUID is migrated from `gfxstudio.mixup.live` or copied between origins.

## Exact browser report

The application-owned release source fixes all metadata for this release:

```json
{
  "installation_id": "00000000-0000-4000-8000-000000000001",
  "app_version": "0.1.0",
  "build": "1",
  "tier": "free"
}
```

The example UUID is fictional. The payload contains exactly four string fields and no others. Version, build, and tier never come from user input, URLs, Projects, packages, server responses, authentication, or invite state.

The client uses `POST`, `Content-Type: application/json`, `credentials: omit`, `cache: no-store`, `referrerPolicy: no-referrer`, and `redirect: error`. It uses no authorization header, cookies, query parameters, retry, unload resend, or `sendBeacon`. A three-second timer aborts the request. Only a non-redirected `204 No Content` with an empty body is treated as a successful response; this is transport success, not proof of confirmed ingestion. Every failure is silently contained and cannot interrupt authentication, Home, Designer, Operator, Save, or navigation.

## Eligibility and document lifecycle

A report may be attempted only when protocol is HTTPS, the exact hostname is `dekorum.mixup.live`, the page is top-level, the authenticated authoring application is available, the surface is Home/Designer/Operator, the user opted in, and this document has not attempted a report.

The compatibility hostname, direct Render hostname, localhost, loopback IP, previews, Cloudflare Pages previews, Output, frames, auth gates, Request Access, Magic Link confirmation, signed-out state, Local Authority Diagnostics, and Development Debug never report.

Each eligible consented document permits one attempt. Reloading, reopening, duplicating, or restoring as a new document creates a new lifecycle and allows one attempt. Home/Designer/Operator route changes, rerenders, focus, visibility changes, and persisted browser back/forward cache restoration do not. Disabling and re-enabling after an attempt in the same document does not create a second attempt.

## Completed local fixture verification

Mounted fixture smoke passed on September 16, 2026 using fictional in-memory storage and an injected loopback-only transport. Clean initialization showed no consent decision or UUID, zero attempts, a visible toast, the exact message and disclosure, both consent actions, and Privacy settings. **Not now** disabled sharing without generating an ID or report. First enable generated one fictional UUID and one injected attempt. Disable deleted that UUID. Re-enable generated a second fictional UUID while the document attempt count remained one. The transport target stayed validated against the fixture's loopback-only endpoint guard, and production telemetry could not be emitted.

This completed local fixture smoke does not establish Worker/D1 deployment, production ingestion, production consent behavior, or dashboard presentation. Those remain pending stages governed by the deployment order below.

## Worker and D1 isolation

The Worker source is isolated under `cloudflare/dekorum-reopen-telemetry/`. It is separate from the Render application, A-B Roll, the Private Preview dashboard, the Private Preview access endpoint, Supabase, Project storage, and every existing D1 database.

Required future Cloudflare resources:

- Dedicated Worker named `dekorum-reopen-telemetry`
- Dedicated D1 database named `dekorum-reopen-telemetry`
- D1 binding `DB`
- Secret `DEKORUM_METRICS_TOKEN`
- Server-side variable `TELEMETRY_WRITES_ENABLED`, initially `false`
- Custom hostname or exact route for `telemetry.dekorum.mixup.live`
- Daily cron from the template: `17 4 * * *`

The example Wrangler manifest contains an invalid database-ID placeholder and is not ready for deployment. No account ID, database ID, route ID, token, or secret is committed.

Apply only `migrations/0001_installation_summaries.sql` to the dedicated database. Its single mutable `installation_summaries` table holds only SHA-256 installation hash, first seen, last seen, last counted reopen, reopen count, last application version, last build, and tier. There is no raw event history, request log, IP address, user agent, device fingerprint, account, invite, Project, session, or content table.

## Ingestion and duplicate suppression

`POST /v1/reopen` and its exact preflight allow only `Origin: https://dekorum.mixup.live`. There is no wildcard, arbitrary-origin reflection, credentialed CORS, or CORS on unrelated routes. Compatibility, Render, localhost, preview, arbitrary, and missing origins are rejected.

The Worker requires exact JSON content type, a body no larger than 512 bytes, exactly four string keys, UUID v4, exact version `0.1.0`, numeric-string build `1`, and tier `free`. Extra fields, wrong types, malformed Unicode, invalid JSON, oversized values, credentials, query strings, or other methods fail generically without echoing input.

Before persistence, the Worker SHA-256 hashes `dekorum-reopen-v1:<installation UUID>`. Only the hash is stored. The raw UUID is never persisted, returned, or logged.

One atomic D1 upsert creates or updates the installation summary. A request less than 60 seconds after the last counted reopen updates `last_seen` and metadata but does not increment `reopen_count`. At 60 seconds or later it increments once and advances `last_counted_reopen`. Both paths return the same empty 204 response, so suppression is not observable to the browser. This window prevents accidental duplicate dispatch; it is not comprehensive abuse protection.

If `TELEMETRY_WRITES_ENABLED` is missing, malformed, or anything except exact `true`, a valid report receives the normal empty 204 without a write. Metrics protection remains separate. Once deployed, this provides a Worker-side write rollback without redeploying Dekorum.

## Retention

The scheduled handler calculates a deterministic UTC calendar cutoff 24 months before its scheduled time and deletes only rows with `last_seen` earlier than that cutoff. A row immediately short of 24 months inactive is retained; a row exactly 24 months inactive is retained; a row older than 24 months is deleted. Cleanup is idempotent, creates no archive, logs no hash, and returns no deleted row.

Cloudflare account-level log retention must be reviewed before deployment. Worker observability is disabled in the template to avoid accidental payload or request logging. Any later operational logging must remain generic and must never include payloads, UUIDs, hashes, tokens, IP addresses, user agents, aggregates, or database rows.

## Protected aggregate metrics

`GET /v1/metrics` requires exact bearer authentication with `DEKORUM_METRICS_TOKEN`, has no browser CORS, returns `Cache-Control: no-store`, and exposes only bounded aggregates:

- **Unique installations:** number of rows in `installation_summaries`.
- **Returning installations:** rows whose `reopen_count` is at least 2.
- **Free installations:** rows whose last reported tier is `free`.
- **Professional installations:** rows whose last reported tier is `professional`; zero initially because ingestion accepts only `free`.
- **Last-seen application versions/builds:** at most 100 groups by each installation's last reported `app_version` and `build`, with an installation count per group.

The route returns no raw rows, installation hashes, UUIDs, per-installation timestamps, identity, invite data, or upstream bodies. Database failures are generic. Dashboard presentation is deferred.

## Permanent privacy separation

Private-preview access administration and anonymous product telemetry are separate systems and must never be joined through a common identifier.

The Worker uses no Supabase, access-admin endpoint, authentication token, account identity, email, invite, Project, session, Output, or Private Preview status. It has its own hostname, Worker, D1 database, table, metrics secret, write control, and later dashboard record.

## Required staged deployment order

1. Create a dedicated Dekorum Worker.
2. Create a dedicated Dekorum D1 database.
3. Apply only the new telemetry migration.
4. Configure the dedicated D1 binding, metrics secret, and server-side write control.
5. Keep writes disabled.
6. Configure `telemetry.dekorum.mixup.live`.
7. Verify exact CORS, forbidden-origin rejection, metrics authentication, no query strings, and empty 204 behavior.
8. Enable writes.
9. Perform a synthetic consented Worker smoke using only a fictional UUID and no account identifier.
10. Merge and deploy the Dekorum browser reporter and consent UI.
11. Perform opt-in and opt-out production smoke without recording account identity.
12. Observe bounded aggregate behavior through the protected route.
13. Add a separate anonymous dashboard section only in a later authorized pass.

Before enabling writes, decide and configure appropriate Cloudflare account-level rate limiting without adding IP storage to the application. Review account-level request/log retention and confirm that the provider configuration matches this privacy posture.

## Rollback sequence

1. Set `TELEMETRY_WRITES_ENABLED` to `false`; valid requests continue receiving empty 204 responses without writes.
2. Verify the protected metrics route remains authenticated and no new D1 counts appear.
3. If the client UI must be withdrawn, roll back the Dekorum application through the normal reviewed deployment path.
4. Keep the Worker response contained while deployed clients age out; do not redirect ingestion.
5. Remove the custom route or Worker only after no deployed client depends on it.
6. Retain the dedicated D1 database for the documented 24-month policy unless separately authorized for deletion.
7. Never merge this data into another product, Private Preview administration, Supabase, Projects, or A-B Roll during rollback.

## Production smoke checklist for later deployment

- [ ] Writes begin disabled.
- [ ] Health and existing authenticated authoring remain unchanged.
- [ ] Exact canonical-origin preflight succeeds; compatibility, Render, localhost, preview, arbitrary, missing, and credentialed requests fail.
- [ ] Metrics reject missing and invalid tokens and expose no browser CORS.
- [ ] A fictional UUID with the exact four-field payload receives an empty 204 while writes are disabled and creates no row.
- [ ] After enabling writes, one fictional UUID creates one hashed summary row without preserving the raw UUID.
- [ ] A duplicate inside 60 seconds returns 204 without increment; a report at 60 seconds or later increments once.
- [ ] The consent toast appears only after eligible authenticated canonical Home with no decision.
- [ ] **Not now** dismisses the prompt, leaves sharing off, creates no UUID, and does not report.
- [ ] Settings can enable sharing and trigger one immediate attempt.
- [ ] Home, Designer, and Operator navigation in one document creates no second attempt; reload creates one new attempt.
- [ ] Disabling removes the local UUID and stops future reports; re-enabling creates a new UUID.
- [ ] Output, compatibility, Render, localhost, previews, auth gates, Request Access, frames, signed-out state, diagnostics, and Debug show no telemetry UI and emit no request.
- [ ] No request failure changes application UI or workflow behavior.
- [ ] Aggregates use the documented definitions and expose no raw row or identifier.
- [ ] Scheduled cleanup retains the exact 24-month cutoff and deletes only older inactive rows.
- [ ] No identity, account, invite, Project, session, creative content, Output activity, IP, user agent, or payload appears in storage or application logs.

Deployment, provider resource creation, production smoke, and dashboard integration remain pending.
