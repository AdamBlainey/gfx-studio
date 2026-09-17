# Dekorum Anonymous Reopen Telemetry Gate A/B Checkpoint

## Status

Infrastructure Gates A and B completed on September 16, 2026. The isolated Cloudflare resources and synthetic ingestion contract are proven. Production is safely parked with `TELEMETRY_WRITES_ENABLED="false"` and D1 empty.

This is an infrastructure-readiness checkpoint, not a product rollout. The Dekorum application telemetry UI has not been merged or deployed, production users cannot opt in through the deployed application, and anonymous ingestion is not live for real users. Gate C requires separate explicit authorization. Dashboard presentation remains later separate work.

## Git and tooling baseline

- Feature branch and upstream: `feature/dekorum-anonymous-reopen-telemetry-foundation` at `c2cc3a19dcfbcbd46eeaa43737c1f7af24553e1d`.
- Foundation commit: `5b67b6e69dd9e61addc04b221fcc077eba559048`.
- Isolated Wrangler-tooling commit: `c2cc3a19dcfbcbd46eeaa43737c1f7af24553e1d`.
- Local `main` and recorded `origin/main`: `b496fceb41cc6053fe163a6bda17e964d01b29e1`.
- Project-local Wrangler: pinned to `4.133.0`.
- No Dekorum application merge or deployment occurred.

## Gate A infrastructure

The following isolated resources exist:

```text
Worker: dekorum-reopen-telemetry
D1 database: dekorum-reopen-telemetry
D1 binding: DB
Secret: DEKORUM_METRICS_TOKEN
Variable: TELEMETRY_WRITES_ENABLED
Custom domain: telemetry.dekorum.mixup.live
Cron: 17 4 * * *
```

`workers.dev` and Worker observability are disabled. No application logging, Tail Worker, Logpush destination, OpenTelemetry export, KV, R2, Queue, Durable Object, Analytics Engine, Hyperdrive, wildcard route, or dashboard integration was introduced.

The metrics token remains in the macOS login Keychain under service `Dekorum Telemetry Metrics Token` and account `metrics`. Its value is not recorded here. This checkpoint also excludes Cloudflare account IDs, zone IDs, D1 identifiers, credentials, test installation values, installation hashes, and raw provider output.

## D1 schema and empty state

Only `migrations/0001_installation_summaries.sql` was applied. The expected STRICT summary table and cleanup index remain intact. No event-history table was created. Raw installation UUIDs are never persisted. The database is empty at this checkpoint.

## Corrected WAF boundary

The active rate-limit rule matches exactly:

```text
Hostname = telemetry.dekorum.mixup.live
Method = POST
Path = /v1/reopen
```

IP is Cloudflare's transient edge rate-limit characteristic. The rule permits 10 requests per 10 seconds, blocks for 10 seconds, is active, and is first in execution order. The host, method, and path predicates prevent the rule from consuming unrelated `mixup.live` traffic or CORS preflights. The Worker application, D1, and metrics do not receive, store, or expose an IP identifier from the WAF rule.

Bounded validation proved:

- 15 OPTIONS preflights returned 15 × 204 and no 429.
- 20 invalid matching POST requests returned 10 × Worker 400 followed by 10 × Cloudflare 429.
- After 15 seconds, another invalid POST reached the Worker and returned its normal 400.
- No redirect or response-data leakage occurred.
- No WAF event identity, source IP, or security-event metadata was inspected.

This record makes no provider-wide log-retention guarantee.

## Active-deployment verification method

The reliable inspection method is:

1. Resolve the active version through the current deployment record.
2. Require exactly one active allocation at 100% traffic.
3. Inspect that exact version.
4. Never infer the active version from first or last position in version-list output.

This method independently proved:

- Initial writes-disabled version: exact `"false"`, one allocation, 100% traffic, expected D1 binding.
- Temporary writes-enabled synthetic-test version: exact `"true"`, one allocation, 100% traffic, expected D1 binding.
- Final restored version: exact `"false"`, one allocation, 100% traffic, expected D1 binding.

## Synthetic lifecycle

One authorized fictional installation exercised the isolated ingestion contract without recording its UUID or derived hash in documentation:

1. The first valid POST returned an empty, nonredirected 204.
2. Exactly one hashed summary row existed with `reopen_count` 1.
3. An immediate duplicate returned 204 while the row count and `reopen_count` remained one.
4. After at least 65 seconds, a third valid POST returned 204.
5. The same row remained and `reopen_count` advanced to 2.
6. No second row or event-history record appeared.
7. The raw UUID was never persisted.

## Metrics proof

- A missing token returned 401.
- An invalid token returned 401.
- The Keychain-held token returned 200.
- Successful metrics used `Cache-Control: no-store` and exposed no browser CORS.
- The synthetic aggregate contained one unique installation, one returning installation, one free installation, zero professional installations, and one `0.1.0` / build `1` group.
- No UUID, hash, raw row, per-installation timestamp, identity, invite, Project, session, content, IP, user-agent, or Private Preview field was returned.

## Cleanup and final provider state

Exactly one synthetic row matched the locally derived hash, and exactly one row was deleted. Final D1 row count is zero. Final metrics contain zero counts and an empty versions list. The table and cleanup index remain intact.

The final active deployment has one allocation at 100% traffic, the expected D1 binding, and `TELEMETRY_WRITES_ENABLED` exact `"false"`. A final valid request returned 204 and stored nothing. The custom-domain HTTPS endpoint remains reachable, cron remains `17 4 * * *`, and observability and `workers.dev` remain disabled. Temporary deployment files were removed, and no secret-bearing temporary file remains.

## Privacy and product boundaries

Private-preview access administration and anonymous product telemetry remain separate systems and must never be joined through a common identifier.

Consent remains explicit opt-in and off by default. Disabling sharing deletes the browser's local installation UUID but cannot retroactively delete already aggregated server data. Application code collects no identity, Shows, graphics, Projects, sessions, Output activity, diagnostics, route history, IP address, user agent, referrer, or device fingerprint. Cloudflare's edge-level WAF may use IP transiently for rate limiting; the Worker application, D1, and metrics do not receive, store, or expose an IP identifier from that rule.

## Gate C boundary

The remaining production-ingestion gate must:

1. Reconfirm the clean Git and provider baseline.
2. Enable writes using a reviewed configuration that changes only `TELEMETRY_WRITES_ENABLED`.
3. Resolve the current deployment record.
4. Prove exact `"true"`, one allocation, 100% traffic, and the expected D1 binding.
5. Confirm D1 is empty before application rollout.
6. Merge and deploy the reviewed Dekorum application feature.
7. Perform an authenticated production consent smoke only on exact canonical HTTPS `dekorum.mixup.live`.
8. Verify only aggregate metrics; do not inspect installation hashes or underlying rows.
9. Leave writes enabled only after the complete application and ingestion smoke passes.
10. Immediately redeploy writes disabled if deployment verification or production smoke is ambiguous or fails.

Dashboard presentation remains a later, separate scope.

## Verification evidence

- Application suite: 596/596 passing.
- Isolated Worker suite: 14/14 passing.
- Relevant JavaScript syntax checks: passed.
- `git diff --check`: passed.
- Protected archive: clean and untouched.
- No real-user telemetry occurred.
- No Dekorum application deployment occurred.
- No dashboard work occurred.

Gates A and B are complete. The Worker, D1, custom domain, cron, metrics authentication, validation, rate limiting, duplicate suppression, aggregation, and cleanup contracts are proven. Production remains safely parked with writes disabled and D1 empty until a separately authorized Gate C.
