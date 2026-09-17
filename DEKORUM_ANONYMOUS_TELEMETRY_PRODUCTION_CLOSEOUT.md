# Dekorum Anonymous Reopen Telemetry Production Closeout

This is the definitive evidence and operational record for the completed opt-in anonymous reopen telemetry rollout. Gates A, B, and C are complete. The foundation is live for explicitly opted-in, eligible canonical production authoring; dashboard presentation and broader analytics remain separate deferred work.

## A. Git baseline and merge

- Feature commit: `dae4a4c0ee9f3580d70fb478c68ae47864dc7376`
- Merge commit: `86fc0cc2281f587a6a3e89d8472d56e665532054`
- Merge subject: `Merge opt-in anonymous reopen telemetry foundation`
- First parent: `b496fceb41cc6053fe163a6bda17e964d01b29e1`
- Second parent: `dae4a4c0ee9f3580d70fb478c68ae47864dc7376`

The normal `main` push succeeded. The feature branch remains retained.

## B. Exact merged inventory

The merge contained exactly these 23 paths:

```text
AGENTS.md
DEKORUM_ANONYMOUS_TELEMETRY_DEPLOYMENT.md
DEKORUM_ANONYMOUS_TELEMETRY_GATE_AB_CHECKPOINT.md
DOCS_INDEX.md
KNOWN_RISKS.md
PASS_11P_LIGHTWEIGHT_TELEMETRY_PLAN.md
PRODUCT_DIRECTION.md
README.md
SMOKE_TESTS.md
anonymous-reopen-telemetry.js
app.js
cloudflare/dekorum-reopen-telemetry/.gitignore
cloudflare/dekorum-reopen-telemetry/migrations/0001_installation_summaries.sql
cloudflare/dekorum-reopen-telemetry/package-lock.json
cloudflare/dekorum-reopen-telemetry/package.json
cloudflare/dekorum-reopen-telemetry/src/worker.js
cloudflare/dekorum-reopen-telemetry/tests/worker.test.js
cloudflare/dekorum-reopen-telemetry/wrangler.toml.example
surfaces.css
telemetry-release.js
tests/anonymous-reopen-telemetry.test.js
tests/fixtures/anonymous-reopen-telemetry.html
tests/reducers.test.js
```

## C. Verification

Pre-merge and post-merge verification passed:

- Application suite: **596/596 passing**
- Worker suite: **14/14 passing**
- Seven relevant JavaScript syntax checks: passed
- SQL schema validation: passed
- TOML safety validation: passed
- Credential scan: passed
- `git diff --check`: passed
- Protected archive: clean
- Dependencies and root lockfiles: unchanged

## D. Provider architecture

The isolated production resources are:

```text
Worker: dekorum-reopen-telemetry
D1 database: dekorum-reopen-telemetry
D1 binding: DB
Custom domain: telemetry.dekorum.mixup.live
Cron: 17 4 * * *
Metrics secret: DEKORUM_METRICS_TOKEN
Write control: TELEMETRY_WRITES_ENABLED
```

The final verified state had one active Worker deployment receiving 100% of traffic, exact `TELEMETRY_WRITES_ENABLED="true"`, the expected D1 binding, and the configured metrics secret. Observability and `workers.dev` were disabled. No application logging, export destination, or additional provider resource was introduced during Gate C.

## E. WAF contract

The active rate-limit predicate is exact:

```text
Hostname = telemetry.dekorum.mixup.live
Method = POST
Path = /v1/reopen
```

It uses IP as Cloudflare's transient edge rate-limit characteristic, permits 10 requests per 10 seconds, blocks for 10 seconds, is active, and is first in execution order. Cloudflare may use source IP transiently at its edge to enforce this limit. The telemetry Worker, D1 schema, metrics response, and application payload do not receive or store an IP identifier. This record makes no provider-wide network-metadata retention claim.

## F. Application deployment

The existing automatic Render deployment completed without manual intervention. Canonical health returned HTTP `200` with `{"ok":true}`, authentication configuration retained `https://dekorum.mixup.live`, and compatibility-host health remained available. Served production assets included the telemetry client and release metadata: application version `0.1.0`, build `1`, tier `free`. Output remained chromeless and Program-only, and the checked production consoles remained clear.

Production exposes no trustworthy Git revision identifier. The exact deployed Git hash was not independently verified; served-code markers and observed behavior established that the telemetry build was active.

## G. Consent smoke

The following aggregate transitions were recorded during the authorized September 17, 2026 production smoke:

| Stage | Unique | Returning | Free | Professional |
| --- | ---: | ---: | ---: | ---: |
| Before consent | 0 | 0 | 0 | 0 |
| After **Not now** | 0 | 0 | 0 | 0 |
| After explicit opt-in | 1 | 0 | 1 | 0 |
| After same-document navigation | 1 | 0 | 1 | 0 |
| After new-document reload | 1 | 1 | 1 | 0 |
| After excluded-surface checks | 1 | 1 | 1 | 0 |

The initial prompt, actions, and disclosure matched the reviewed contract. **Not now** created no UUID and no stored aggregate. Explicit opt-in created one anonymous installation summary. Home → Designer → Operator → Home did not create another count. A new document after more than 65 seconds retained consent and changed only returning status. The single observed version group was `0.1.0` / build `1`. The consenting production browser was left with sharing enabled.

These values are smoke-time evidence from an authorized production tester's consenting browser. They are not a promise that current live aggregate totals will remain unchanged.

## H. Request-contract evidence

No raw browser HAR was captured. No request payload, UUID, hash, raw D1 row, or per-installation timestamp was inspected. The exact request and response contract was established from the served audited one-shot client, the deployed audited Worker, and the accepted aggregate transitions. The production response was consistent with the expected empty, nonredirected `204` contract. Aggregate metrics were used for verification.

## I. Excluded surfaces and limitation

Canonical Output displayed no telemetry UI or traffic. Compatibility-host authentication displayed no telemetry controls or traffic. Output remained chromeless and Program-only.

A separate post-opt-in canonical signed-out check was intentionally skipped because it would have disturbed the authenticated production session. The canonical signed-out exclusion had passed in an earlier isolated context and remains covered by automated tests. This is a production-smoke limitation, not a known production defect.

## J. Privacy contract

The client sends exactly four strings:

```text
installation_id
app_version
build
tier
```

The raw UUID is generated and stored only in the consenting browser. The Worker stores only its one-way SHA-256-derived installation hash. Disabling sharing deletes the browser's local UUID but cannot retroactively delete already aggregated server data. D1 stores one mutable summary row per installation rather than an event history. Duplicate reports within 60 seconds do not increment reopen count. Scheduled cleanup deletes inactive rows older than the deterministic 24-month cutoff. Metrics expose aggregates only.

The contract excludes name, email, authentication identity, invite or access status, Shows, graphics, Projects, sessions, Sequence/Preview/Program content, Output activity, route history, IP storage by application telemetry, user agent, referrer, device fingerprint, and Private Preview identifiers.

## K. Separation from Private Preview administration

Private Preview access administration and anonymous product telemetry are permanently separate systems. They have no shared identifier, join, or correlation. The telemetry Worker does not query Supabase or `auth.users`, and the Private Preview dashboard does not receive telemetry installation identifiers. Combining the systems would require a new privacy and architecture decision.

## L. Operational state and rollback

Writes are intentionally enabled. Valid reports from eligible opted-in canonical users may create or update anonymous installation summaries. Metrics access remains authenticated by the dedicated token held in the macOS login Keychain. Dashboard presentation is not implemented.

The emergency kill switch is to deploy the reviewed configuration with `TELEMETRY_WRITES_ENABLED="false"`, resolve the active version through the current deployment record, require one allocation at 100%, and verify exact `"false"` plus the expected D1 binding. In that state, a valid request should return `204` without storing data. Legitimate production rows are not routinely deleted during rollback.

## M. Wrangler-session note

A final read-only Wrangler call encountered an expired CLI session and caused no mutation. The authenticated Cloudflare dashboard independently confirmed the active 100% deployment, exact `"true"` variable, expected D1 binding, configured secret, disabled observability, and scheduled cron. Future CLI provider work may require a fresh Wrangler login. This was not a deployment failure.

## N. Deferred work

The following remain separate and deferred:

- Dashboard metrics presentation
- Broader product analytics
- Event-level telemetry
- Identity or invite correlation
- Project, session, content, or Output analytics
- Professional-tier rollout
- New telemetry fields
- Provider observability
- Log exports
- A different retention policy
- Rate-limit changes
- Hostname retirement
- Infrastructure cleanup
