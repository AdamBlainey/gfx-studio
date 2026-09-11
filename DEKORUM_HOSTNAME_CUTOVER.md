# Dekorum Canonical Hostname Cutover Runbook

## Status and scope

This is the active runbook for a later, explicitly authorized transition from the current canonical application origin:

```text
https://gfxstudio.mixup.live
```

to the planned origin:

```text
https://dekorum.mixup.live
```

Dekorum Phase 3 is closed as an application-readiness pass at merge commit `1b13b11d2719be3a1b8323ad689ca8ce1c369529`. Focused smoke passed on the existing production hostname after automatic deployment, while no external cutover step was performed. This runbook does not configure, activate, certify, smoke-test, or cut over the planned hostname. `https://gfxstudio.mixup.live` remains active and authoritative. Dual-host compatibility does not mean the cutover is complete. See `DEKORUM_PHASE_3_HOSTNAME_READINESS_CLOSEOUT.md` for the verified implementation and old-host smoke record.

## Already implemented in Phase 3

- The application recognizes the current production origin, the planned production origin, the existing direct Render origin, and existing loopback origins through one origin policy.
- Production origins require exact HTTPS origin matching. Unsupported, malformed, deceptive, credential-bearing, path-bearing, query-bearing, and fragment-bearing configured values fail validation.
- `APP_BASE_URL` remains the single authoritative public-base configuration. Its hosted default remains `https://gfxstudio.mixup.live`; a later authorized configuration may select `https://dekorum.mixup.live`.
- `/api/auth/config`, generated application links, Output links, and application-generated authentication redirects use the validated public base according to the existing contract.
- Request Access accepts only an exact approved incoming origin and keeps `request_origin` as metadata. Origin never grants identity, entitlement, or Project access.
- Session-event CORS allows an exact approved Origin, omits CORS for same-origin requests without an Origin header, rejects unsupported origins, and never uses a wildcard.
- Existing current-host Output URLs remain valid. The planned host can serve the same routes after external activation, without an automatic redirect or an identifier rewrite.
- Host derivation ignores arbitrary `X-Forwarded-Host` and `X-Forwarded-Proto` values. Existing loopback host-and-peer checks remain the authority for local-only capabilities.
- Automated policy, configuration, redirect, Request Access, CORS, static-route, Output, format, storage-key, and compatibility tests cover both approved production origins.
- The application can roll back by restoring the former canonical-base value; no Project document, browser cache, or identifier migration is coupled to that setting.

## External steps not yet performed

Each item in this section is outside Phase 3 and needs separate authorization.

| External action | Current fact |
| --- | --- |
| Add or verify the new Render custom domain | Requires live dashboard verification during the authorized cutover phase. |
| Add or verify Cloudflare DNS | Requires live dashboard verification during the authorized cutover phase. |
| Wait for and verify certificate issuance | Requires live dashboard verification during the authorized cutover phase. |
| Add the new Supabase authentication redirect URL | Requires live dashboard verification during the authorized cutover phase. |
| Verify Resend or other email-link implications | Requires live dashboard verification during the authorized cutover phase. |
| Change the authoritative `APP_BASE_URL` value | Requires live dashboard verification during the authorized cutover phase. |
| Verify browser authentication on the new origin | Requires live dashboard verification during the authorized cutover phase. |
| Verify Request Access on the new origin | Requires live dashboard verification during the authorized cutover phase. |
| Verify account-owned Projects on the new origin | Requires live dashboard verification during the authorized cutover phase. |
| Verify Output in OBS and Wirecast | Requires live dashboard verification during the authorized cutover phase. |
| Decide a future old-host redirect policy | Requires live dashboard verification during the authorized cutover phase. |
| Update dashboard and marketing links | Requires live dashboard verification during the authorized cutover phase. |

Do not infer DNS targets, proxy settings, certificate state, or provider dashboard values from this repository. Record the provider-verified values during the authorized cutover.

## Authentication and browser-storage boundary

> Supabase browser authentication and browser storage are origin-scoped. Moving from `gfxstudio.mixup.live` to `dekorum.mixup.live` may require a fresh sign-in. Server-owned account Projects remain available after authentication.

Old magic links and bookmarks are not assumed to migrate automatically. Phase 3 does not transfer authentication tokens, create a cross-origin session bridge, copy browser storage, or add a hidden migration page.

The `gfxStudio:` browser-storage prefixes are compatibility identifiers and remain unchanged. Because the browser separates storage by origin, Temporary work saved under `gfxstudio.mixup.live` will not automatically appear under `dekorum.mixup.live`. Before changing origins, export every Temporary Show that must be retained as a `.gfxproject.json` file. Account-owned Projects remain on the server and become available after a successful sign-in and entitlement check on the new origin.

## Output and browser-source continuity

Output remains unauthenticated, chromeless, render-only, and Program-only. It does not depend on Supabase browser authentication storage. Existing session and Project identifiers are not rewritten when a URL is generated for either approved host.

Keep `gfxstudio.mixup.live` available throughout the transition. Existing OBS, Wirecast, vMix, bookmarks, and production documentation may contain current-host Output URLs. Phase 3 adds no hostname redirect, and Output browser sources must not be redirected during the initial cutover. Verify the new host directly before considering any later redirect policy.

## Future redirect policy

No redirect is active in Phase 3. A later authoring-only redirect may be considered after the new hostname is configured, certified, and smoke-tested. The old hostname must remain functional during initial cutover so old authentication links, bookmarks, and browser-source URLs continue to work.

Any later redirect must preserve the complete path and query string, must not expose tokens or sensitive fragments in logs or to another origin, and must keep Output exempt until browser-source compatibility is deliberately proven. Do not select a retirement date for the old hostname during this phase. Rollback must remain possible by restoring the former `APP_BASE_URL` value without a code change.

## Required future cutover order

1. Deploy dual-host-ready code while the old hostname remains canonical.
2. Add the new custom domain without removing the old one.
3. Configure DNS using provider-verified values.
4. Confirm certificate and unauthenticated health.
5. Add the new Supabase redirect/callback origin before using new-host magic links.
6. Smoke-test authentication and Request Access on the new hostname.
7. Smoke-test account Project opening and Save/reopen.
8. Smoke-test Designer → Sequence → Operator → Preview → Program.
9. Smoke-test Output directly and in browser-source software.
10. Change the configured canonical application base only after the new host passes.
11. Keep the old hostname functional.
12. Update dashboard and marketing links separately.
13. Observe before considering redirects.

Do not execute these steps without explicit cutover authorization. For every provider value or state: Requires live dashboard verification during the authorized cutover phase.

## Cutover verification record

Record observed results and timestamps during the authorized cutover rather than predicting them here.

### Infrastructure and public configuration

- [ ] Old-host health remains successful.
- [ ] New-host health succeeds over a valid certificate.
- [ ] `/api/auth/config` on both hosts reports the intentionally selected `publicAppBaseUrl` and no secret values.
- [ ] Unsupported and deceptive Origin/Host probes remain denied at the request boundaries that validate application origin.
- [ ] No unplanned redirect occurs.
- [ ] Provider custom-domain, DNS, certificate, Supabase redirect, and email-link settings were copied into the change record from live dashboards. Requires live dashboard verification during the authorized cutover phase.

### Authentication and Request Access

- [ ] A new-host sign-in request returns to the new host after the new Supabase redirect origin has been added.
- [ ] A fresh sign-in succeeds on the new origin; no token or local browser state is copied from the old origin.
- [ ] Request Access returns its generic result on the new host.
- [ ] Request-origin metadata records only the approved actual origin and grants no entitlement by itself.
- [ ] Sign out remains exact-once and protected authoring fails closed afterward.

### Projects and live workflow

- [ ] Existing account Projects appear after authentication.
- [ ] Open an existing safe test Show in Designer and Operator.
- [ ] Make a bounded test edit, Save Show, reopen it, and confirm persistence.
- [ ] Add one graphic to Sequence, load it into Preview, Take it to Program, and confirm Output.
- [ ] Confirm Project schema version, `.gfxproject.json` portability, session identity, and Project identity are unchanged.

### Output/browser-source matrix

| Browser source | Old host direct | New host direct | Redirect absent | Program-only/chromeless |
| --- | --- | --- | --- | --- |
| Browser tab | [ ] | [ ] | [ ] | [ ] |
| OBS | [ ] | [ ] | [ ] | [ ] |
| Wirecast | [ ] | [ ] | [ ] | [ ] |
| vMix, if used | [ ] | [ ] | [ ] | [ ] |

Keep the old browser-source URLs operational after this matrix passes.

## Rollback outline

1. Restore the former authoritative `APP_BASE_URL` value for `https://gfxstudio.mixup.live`.
2. Keep or restore the old custom domain and its working certificate.
3. Do not delete user Projects.
4. Do not migrate or rewrite Project documents.
5. Do not rewrite `gfxStudio:` storage keys or attempt cross-origin cache copying.
6. Leave old Output URLs operational and return browser sources to those URLs if any were changed manually.
7. Re-test health, authentication, account Project open/Save/reopen, and Output.
8. Record every external change actually made during cutover, its rollback action, owner, and observed result.

Removing the planned host, changing provider settings, and confirming dashboard state all require live dashboard verification during the authorized cutover phase.
