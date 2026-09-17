# Dekorum Anonymous Reopen Telemetry Deployment

## Status

Gates A, B, and C are complete. The isolated Cloudflare Worker, D1 database, custom domain, cron, authenticated aggregate route, exact WAF boundary, synthetic lifecycle, cleanup, application deployment, and authenticated production consent journey have been proven. The anonymous reopen foundation is live for explicitly opted-in eligible canonical production authoring. Production intentionally runs with `TELEMETRY_WRITES_ENABLED="true"`.

The ingestion endpoint is `https://telemetry.dekorum.mixup.live/v1/reopen`. The protected aggregate endpoint is `https://telemetry.dekorum.mixup.live/v1/metrics`. The first legitimate anonymous installation summary and returning-installation behavior passed production smoke on September 17, 2026. Dashboard presentation and broader analytics remain later, separate work. See `DEKORUM_ANONYMOUS_TELEMETRY_PRODUCTION_CLOSEOUT.md` for the definitive current evidence and operational record. `DEKORUM_ANONYMOUS_TELEMETRY_GATE_AB_CHECKPOINT.md` preserves the historical writes-disabled infrastructure checkpoint.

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
  "installation_id": "<generated UUID v4>",
  "app_version": "0.1.0",
  "build": "1",
  "tier": "free"
}
```

The placeholder represents the browser-generated installation UUID and is not a recorded test identity. The payload contains exactly four string fields and no others. Version, build, and tier never come from user input, URLs, Projects, packages, server responses, authentication, or invite state.

The client uses `POST`, `Content-Type: application/json`, `credentials: omit`, `cache: no-store`, `referrerPolicy: no-referrer`, and `redirect: error`. It uses no authorization header, cookies, query parameters, retry, unload resend, or `sendBeacon`. A three-second timer aborts the request. Only a non-redirected `204 No Content` with an empty body is treated as a successful response; this is transport success, not proof of confirmed ingestion. Every failure is silently contained and cannot interrupt authentication, Home, Designer, Operator, Save, or navigation.

## Eligibility and document lifecycle

A report may be attempted only when protocol is HTTPS, the exact hostname is `dekorum.mixup.live`, the page is top-level, the authenticated authoring application is available, the surface is Home/Designer/Operator, the user opted in, and this document has not attempted a report.

The compatibility hostname, direct Render hostname, localhost, loopback IP, previews, Cloudflare Pages previews, Output, frames, auth gates, Request Access, Magic Link confirmation, signed-out state, Local Authority Diagnostics, and Development Debug never report.

Each eligible consented document permits one attempt. Reloading, reopening, duplicating, or restoring as a new document creates a new lifecycle and allows one attempt. Home/Designer/Operator route changes, rerenders, focus, visibility changes, and persisted browser back/forward cache restoration do not. Disabling and re-enabling after an attempt in the same document does not create a second attempt.

## Completed local fixture verification

Mounted fixture smoke passed on September 16, 2026 using fictional in-memory storage and an injected loopback-only transport. Clean initialization showed no consent decision or UUID, zero attempts, a visible toast, the exact message and disclosure, both consent actions, and Privacy settings. **Not now** disabled sharing without generating an ID or report. First enable generated one fictional UUID and one injected attempt. Disable deleted that UUID. Re-enable generated a second fictional UUID while the document attempt count remained one. The transport target stayed validated against the fixture's loopback-only endpoint guard, and production telemetry could not be emitted.

This completed local fixture smoke established the browser-side contract without contacting production. Gates A and B later established the isolated Worker/D1 infrastructure and synthetic provider contract. Gate C subsequently established the production application consent and aggregate behavior; dashboard presentation remains pending.

## Worker and D1 isolation

The Worker source is isolated under `cloudflare/dekorum-reopen-telemetry/`. It is separate from the Render application, A-B Roll, the Private Preview dashboard, the Private Preview access endpoint, Supabase, Project storage, and every existing D1 database.

Deployed isolated Cloudflare resources:

- Dedicated Worker named `dekorum-reopen-telemetry`
- Dedicated D1 database named `dekorum-reopen-telemetry`
- D1 binding `DB`
- Secret `DEKORUM_METRICS_TOKEN`
- Server-side variable `TELEMETRY_WRITES_ENABLED`, currently exact `true`
- Custom domain `telemetry.dekorum.mixup.live`
- Daily cron `17 4 * * *`

`workers.dev` and Worker observability are disabled. No application logging, Tail Worker, Logpush destination, OpenTelemetry export, KV, R2, Queue, Durable Object, Analytics Engine, Hyperdrive, wildcard route, or dashboard integration was introduced. The metrics token is stored in the macOS login Keychain under service `Dekorum Telemetry Metrics Token` and account `metrics`; its value and all provider identifiers remain unrecorded. The committed example Wrangler manifest still contains an invalid database-ID placeholder and is not deployable as-is. No account ID, database ID, route ID, token, or secret is committed.

Only `migrations/0001_installation_summaries.sql` was applied to the dedicated database. Its expected STRICT `installation_summaries` table and cleanup index remain intact. The table holds only SHA-256 installation hash, first seen, last seen, last counted reopen, reopen count, last application version, last build, and tier. No raw UUID is persisted, and no event-history, request-log, IP-address, user-agent, device-fingerprint, account, invite, Project, session, or content table exists. The database was empty at the historical Gate A/B checkpoint. Gate C then permitted legitimate opted-in production summaries under the documented retention contract.

## Ingestion and duplicate suppression

`POST /v1/reopen` and its exact preflight allow only `Origin: https://dekorum.mixup.live`. There is no wildcard, arbitrary-origin reflection, credentialed CORS, or CORS on unrelated routes. Compatibility, Render, localhost, preview, arbitrary, and missing origins are rejected.

The Worker requires exact JSON content type, a body no larger than 512 bytes, exactly four string keys, UUID v4, exact version `0.1.0`, numeric-string build `1`, and tier `free`. Extra fields, wrong types, malformed Unicode, invalid JSON, oversized values, credentials, query strings, or other methods fail generically without echoing input.

Before persistence, the Worker SHA-256 hashes `dekorum-reopen-v1:<installation UUID>`. Only the hash is stored. The raw UUID is never persisted, returned, or logged.

One atomic D1 upsert creates or updates the installation summary. A request less than 60 seconds after the last counted reopen updates `last_seen` and metadata but does not increment `reopen_count`. At 60 seconds or later it increments once and advances `last_counted_reopen`. Both paths return the same empty 204 response, so suppression is not observable to the browser. This window prevents accidental duplicate dispatch; it is not comprehensive abuse protection.

If `TELEMETRY_WRITES_ENABLED` is missing, malformed, or anything except exact `true`, a valid report receives the normal empty 204 without a write. Metrics protection remains separate. Once deployed, this provides a Worker-side write rollback without redeploying Dekorum.

## Retention

The scheduled handler calculates a deterministic UTC calendar cutoff 24 months before its scheduled time and deletes only rows with `last_seen` earlier than that cutoff. A row immediately short of 24 months inactive is retained; a row exactly 24 months inactive is retained; a row older than 24 months is deleted. Cleanup is idempotent, creates no archive, logs no hash, and returns no deleted row.

Provider-wide request and security-event retention remains outside this application-level checkpoint; no provider-wide retention guarantee is claimed. Worker observability is disabled to avoid application logging. Any later operational logging must remain generic and must never include payloads, UUIDs, hashes, tokens, IP addresses, user agents, aggregates, or database rows.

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

## Corrected WAF boundary

The active rate-limit rule matches only the exact combination of hostname `telemetry.dekorum.mixup.live`, method `POST`, and path `/v1/reopen`. It uses IP as Cloudflare's transient edge rate-limit characteristic, permits 10 requests per 10 seconds, blocks for 10 seconds, is active, and is first in execution order. The host, method, and path predicates exclude unrelated `mixup.live` traffic and CORS preflights. The Worker application, D1, and metrics do not receive, store, or expose an IP identifier from this rule.

Bounded validation sent 15 preflights, all of which returned 204 without a 429. Twenty invalid matching POST requests produced 10 Worker 400 responses followed by 10 Cloudflare 429 responses. After 15 seconds, another invalid POST reached the Worker and returned 400. No redirect or response-data leakage occurred. No WAF event identity, source IP, or security-event metadata was inspected.

## Active-deployment inspection rule

Resolve the active version through the current deployment record, require exactly one allocation at 100% traffic, and inspect that exact version. Never infer the active version from first or last position in version-list output. This method proved the initial writes-disabled version, the temporary writes-enabled synthetic-test version, and the restored writes-disabled Gate A/B version. Each had one 100% allocation and the expected D1 binding; the inspected write value was respectively exact `"false"`, exact `"true"`, and exact `"false"`. Gate C used the same method to prove the final production deployment has one 100% allocation, exact `"true"`, and the expected D1 binding.

## Completed Gate C: application and real-ingestion rollout

Gate C completed on September 17, 2026. The reviewed application feature was merged at `86fc0cc2281f587a6a3e89d8472d56e665532054` and deployed automatically by Render. The current Worker deployment was resolved through its deployment record and proved exact `"true"`, one allocation, 100% traffic, and the expected D1 binding. The authenticated production consent smoke ran only on exact canonical HTTPS `dekorum.mixup.live` and used aggregate metrics without inspecting installation hashes or underlying rows.

**Not now** created no aggregate. Explicit opt-in created the first legitimate anonymous summary. Same-document Home, Designer, Operator, and Home navigation did not increment it. A new document after more than 65 seconds changed returning installations from zero to one while unique installations remained one. The smoke-time values were one unique, one returning, one free, zero professional, and one `0.1.0` / build `1` group; live totals may change. The consenting production browser was left with sharing enabled. Dashboard presentation remains a later separate scope.

## Rollback sequence

1. Set `TELEMETRY_WRITES_ENABLED` to `false`; valid requests continue receiving empty 204 responses without writes.
2. Verify the protected metrics route remains authenticated and no new D1 counts appear.
3. If the client UI must be withdrawn, roll back the Dekorum application through the normal reviewed deployment path.
4. Keep the Worker response contained while deployed clients age out; do not redirect ingestion.
5. Remove the custom route or Worker only after no deployed client depends on it.
6. Retain the dedicated D1 database for the documented 24-month policy unless separately authorized for deletion.
7. Never merge this data into another product, Private Preview administration, Supabase, Projects, or A-B Roll during rollback.

## Gate A/B checkpoint and Gate C smoke

The Gate A/B items below describe the historical writes-disabled checkpoint; Gate C records the later production state.

- [x] Infrastructure began and ended Gate A/B with writes disabled and D1 empty.
- [x] Exact canonical-origin preflight, contained write-disabled 204 behavior, metrics authentication, and browser-CORS exclusion passed.
- [x] The corrected WAF excluded preflights and rate-limited only matching host/method/path POST traffic.
- [x] One authorized fictional installation proved the lifecycle, duplicate suppression, aggregates, and exact cleanup without preserving the raw UUID.
- [x] Gate C reconfirmed health and authenticated canonical authoring, enabled writes, and proved one 100% active allocation with exact `"true"` and the expected D1 binding.
- [x] The consent toast appeared only after eligible authenticated canonical Home with no decision; its actions and disclosure matched the reviewed contract.
- [x] **Not now** left sharing off and created no UUID or aggregate.
- [x] Privacy settings enabled sharing and triggered one immediate attempt.
- [x] Home, Designer, Operator, and Home navigation in one document created no second count; a new document after more than 65 seconds established returning-installation behavior.
- [x] Canonical Output and compatibility-host authentication showed no telemetry UI or traffic; Output remained chromeless and Program-only.
- [x] Aggregate verification exposed no raw row or identifier. The request contract was established from audited served client and Worker code plus aggregate transitions.
- [x] A separate post-opt-in canonical signed-out check was skipped to preserve the authenticated production session. That exclusion had passed in an earlier isolated context and remains covered by automated tests.
- [x] Writes remain intentionally enabled. Consent remains optional, off by default, and reversible on the client.
- [x] No identity, account, invite, Project, session, creative content, Output activity, application-stored IP, user agent, referrer, or device fingerprint enters telemetry storage or metrics.

See `DEKORUM_ANONYMOUS_TELEMETRY_PRODUCTION_CLOSEOUT.md` for the complete evidence, smoke-time aggregate transitions, operational state, and limitations. Dashboard integration remains later separate work.
