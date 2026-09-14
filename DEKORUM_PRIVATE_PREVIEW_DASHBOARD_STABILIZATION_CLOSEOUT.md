# Dekorum Private Preview Dashboard Stabilization Closeout

Date: September 14, 2026

## Scope and conclusion

The bounded Dekorum Private Preview dashboard stabilization is complete in production. It corrected access reporting and added a protected, read-only identified list across two repositories without adding access mutations, authentication-account correlation, activation tracking, telemetry linkage, or broader dashboard redesign.

The rollout used two gates so GFX and the Cloudflare Pages dashboard did not change simultaneously. Gate A proved the existing dashboard remained operational after the GFX contract changed. Gate B then deployed the new dashboard and verified its complete read-only experience. No production access record was modified during either gate, and no tester identity or production count is recorded here.

## Repository history

### GFX Studio

- Repository: `/Users/adamdblainey/GFX Studio`
- Baseline: `f34f0dfd082f423f9135049b1fc22550262a7cb9`
- Feature: `bb3ded91df2abf07f3e75ddcc92257b8f2f99e74` — `Stabilize private preview access reporting`
- Merge: `08826df488ef2da0095aa301b84acd6ed081347c` — `Merge private preview access reporting stabilization`
- Automated result: 582/582 tests passing and `git diff --check` passing

### mixup-dashboard

- Repository: `/Users/adamdblainey/mixup-dashboard`
- Baseline: `a031c75931b0e8e052a6b3c03dad911f973da38d`
- Feature: `e3e6c6f44b5523c8f484ca3a0ff8d7cc5f3c418d` — `Add Dekorum private preview access dashboard`
- Merge: `0e7bb1c43a34f7b318253d25364fa8645169bde2` — `Merge Dekorum private preview access dashboard`
- Automated result: 11/11 tests passing, JavaScript syntax checks passing, and diff checks passing

## Root causes corrected

The former GFX endpoint queried only the newest 50 `beta_invites` rows and derived cards from stored status without applying current expiry. The dashboard therefore could not claim complete totals. It also labelled legacy `accepted` as Signed in even though the implementation did not query `auth.users`, had no automatic `invited` to `accepted` activation lifecycle, and possessed no authentication evidence for activation or sign-in.

The former GFX response included some identified request data, but the dashboard proxy discarded it. Adam could see aggregate cards but could not see exactly who had requested access or which stored invite records currently represented entitlement.

Request origin/environment remains notification metadata and is not stored in the committed invite schema. The committed schema also has no revocation timestamp. The stabilized dashboard does not invent or display either field.

## Truthful status model

| Stored condition | Displayed meaning | Current access |
| --- | --- | ---: |
| Structurally valid `pending` with valid, unelapsed or absent expiry | Pending request | No |
| Structurally valid `invited` with valid, unelapsed or absent expiry | Current access — invited entitlement | Yes |
| Structurally valid legacy `accepted` with valid, unelapsed or absent expiry | Current access — legacy accepted entitlement | Yes |
| Structurally valid `revoked` | Revoked | No |
| Expired or malformed non-revoked entitlement | Expired / Needs Review | No |
| Unknown or structurally invalid record | Expired / Needs Review | No |

Revocation has precedence over expiry. A structurally valid stored `revoked` record stays **Revoked** when its expiry is elapsed or malformed.

Legacy `accepted` is a stored entitlement state. It is not evidence that a person activated access, signed in, created an authentication account, confirmed an email, entered successfully for the first time, or signed in recently. Activation, first sign-in, and last sign-in are not tracked by this dashboard.

## Complete reporting design

The GFX administrative endpoint now reads `beta_invites` through deterministic server-side pagination ordered by stored creation time and email. It uses 100-row pages, verifies the exact count remains consistent across pages, verifies every expected page length, and requires the collected record total to equal that count. A missing page, changing count, malformed response, timeout, or exceeded defensive bound fails the complete refresh generically instead of returning partial totals or records.

The defensive bound is 100 pages or 10,000 records. It is an implementation limit and is not a claim about the number of production records.

Successful responses use schema version 2, set `complete: true`, include a server-generated `refreshed_at` timestamp, and return a summary derived from the complete allowlisted record array. GFX temporarily retains the legacy capped `counts` and `recent` fields for rollout compatibility. Their removal is not part of this closeout.

The dashboard validates schema version, completeness, refresh timestamp, every record, and equality between the supplied summary and the derived record counts. On initial failure it leaves totals unknown rather than showing invented zeros. After a successful refresh it preserves the last complete display if a later refresh fails. It permits one active refresh at a time and prevents a stale response from replacing a newer result.

## Identified-field boundary

The schema-v2 contract allowlists exactly these record fields:

- `name`
- `email`
- `context`
- `requested_at`
- `access_state`
- `access_reason`
- `stored_status`
- `expires_at`
- `accepted_status_at`

The production table displays these eight columns:

- **Name**
- **Email**
- **Context / use case**
- **Requested**
- **Computed access state**
- **Stored status**
- **Expiry**
- **Accepted status set**

`requested_at` derives from stored `created_at`. `accepted_status_at`, when present, derives from stored `accepted_at` and is labelled according to that literal stored-status meaning. It is not activation, first-sign-in, or last-sign-in evidence. Missing optional values are handled safely.

The contract does not invent or expose request origin, revocation time, approval time, authentication-account state, first sign-in, last sign-in, or Project, session, creative-content, installation, or telemetry identifiers.

## Security and privacy architecture

- The dashboard page and `/api/gfx-invite-funnel` remain inside the dashboard Basic Auth middleware boundary.
- The browser calls the same-origin Pages Function and never receives the GFX administrative token.
- The Pages Function sends the administrative token only in its server-to-server request to the GFX endpoint.
- The Supabase service-role key remains server-only in GFX.
- Both administrative API layers return `Cache-Control: no-store`.
- The Pages Function validates and allowlists the upstream schema, summary, records, field lengths, states, reasons, and timestamps before returning data.
- Identified records are not written to browser persistence or logs.
- Generic errors omit records, emails, context, tokens, credentials, SQL details, secrets, and upstream bodies.
- No wildcard CORS policy was added.
- No `auth.users` query or authentication-account correlation was added.
- Invite administration data is not joined to Projects, sessions, installations, or anonymous telemetry.
- The dashboard remains read-only and contains no approve, decline, revoke, restore, resend, delete, status-change, invite-email, or Supabase Auth mutation control.

Private-preview access administration and anonymous product telemetry are separate systems and must never be joined through a common identifier.

## Gate A — GFX first

GFX feature `bb3ded9` was merged into `main` as `08826df`. The 582/582 test suite and `git diff --check` passed, and `main` was pushed normally for Render's existing automatic deployment.

Public health returned HTTP 200 with `{"ok":true}`. Publicly served behavior exposed the complete schema-v2 contract while retaining legacy `counts` and capped `recent`. The still-deployed **GFX Studio Private Preview** legacy widget refreshed successfully, reported Connected, and loaded its aggregate cards. The unrelated A-B Roll widget also remained functional. No dashboard deployment occurred during Gate A.

This proved the GFX-first compatibility path. The public GFX service has no trustworthy revision marker, so the served health and schema-v2 behavior establish availability without independently proving that the exact Render Git revision was `08826df`.

## Gate B — dashboard second

Dashboard feature `e3e6c6f` was merged into dashboard `main` as `0e7bb1c`. The 11/11 test suite, JavaScript syntax checks, and diff checks passed. Dashboard `main` was pushed normally, and Cloudflare Pages reported a successful deployment for exact revision `0e7bb1c`.

Production then displayed **Dekorum Private Preview** in place of the legacy widget. The canonical application link targeted `https://dekorum.mixup.live/`. All four summary cards loaded: **Pending Requests**, **Current Access**, **Revoked**, and **Expired / Needs Review**. Visible copy explained the predicates, and there was no Activated or Signed in card. The protected identified list loaded, **All records** was the default view, every accessible status filter worked, returning to **All records** restored the complete list, and refresh reported complete data with a current successful timestamp. The A-B Roll widget remained connected and functional.

No access record was modified. No tester name, email, context, access detail, or production count was copied into chat or this closeout. No manual provider configuration changed.

## Rollout and rollback compatibility

The two-service boundary is safe in either order:

- **GFX first:** schema v2 keeps legacy `counts` and capped `recent`, which kept the old dashboard operational during Gate A.
- **Dashboard first or temporary rollback:** the new dashboard rejects legacy schema-v1 partial data. It does not display partial totals or invent zero values. It preserves the last complete display when available, leaves unrelated widgets operational, and recovers on the next successful complete schema-v2 refresh.

The legacy response fields remain part of the compatibility boundary after this closeout. Retiring them requires a separately authorized compatibility decision.

## Deferred work

The following work remains outside this stabilization:

- Approve, decline, revoke, restore, resend access, and every other dashboard mutation
- Activation tracking and first- or last-sign-in tracking
- `auth.users` correlation
- Invite-lifecycle changes
- Database migrations and RLS changes
- Request-origin persistence and revocation-timestamp persistence
- Anonymous telemetry
- Marketing-site changes
- Compatibility-host retirement
- Broad dashboard redesign
- Removal of the legacy rollout fields

## Final conclusion

The dashboard now reports complete, truthful private-preview access state and gives Adam a protected read-only identified list with clear data limits. The staged rollout demonstrated backward compatibility before the new dashboard deployed, then verified the new production experience without mutating access data. The GFX deployment's exact Git revision remains independently unverifiable because the service exposes no trustworthy revision identifier; the served schema-v2 contract and successful compatibility smoke establish the behavior actually observed. Cloudflare Pages did report exact dashboard revision `0e7bb1c` as deployed.
