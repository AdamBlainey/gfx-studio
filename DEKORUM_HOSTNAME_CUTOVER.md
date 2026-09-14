# Dekorum Canonical Hostname Cutover Record

## Status and scope

Dekorum Phase 4 completed the production hostname cutover on September 12, 2026. The hostname roles are now:

```text
Canonical application:    https://dekorum.mixup.live
Compatibility hostname:   https://gfxstudio.mixup.live
Direct Render hostname:   https://gfx-studio.onrender.com
```

Phase 3 supplied the dual-host application readiness at merge commit `1b13b11d2719be3a1b8323ad689ca8ce1c369529`. Phase 4 used application baseline `5e15f462f73ad2814570628ea2c3bde06c3f10fb` and required no source change. User-performed provider configuration and production smoke established the cutover. Production exposes no trustworthy Git revision identifier, so the exact deployed commit was not independently verified.

This document now records the completed cutover and retains compatibility and rollback guidance. `DEKORUM_PHASE_4_HOSTNAME_CUTOVER_CLOSEOUT.md` is the definitive evidence record.

## Completed provider configuration

### Cloudflare

- Added the `dekorum` CNAME pointing to `gfx-studio.onrender.com`.
- Kept the record DNS-only with Auto TTL.
- No `dekorum` AAAA record exists.
- The zone encryption mode was Full.
- No broader Cloudflare configuration was changed.

### Render

- Added and verified `dekorum.mixup.live` as a custom domain and issued an active certificate.
- Changed only `APP_BASE_URL`, from `https://gfxstudio.mixup.live` to `https://dekorum.mixup.live`, then saved and manually deployed.
- Render reported the service live with the canonical hostname as its primary URL and the retained hostnames still available.
- No source change or other intentional Render configuration change occurred.

### Supabase and email identity

- Changed the Site URL to `https://dekorum.mixup.live`.
- Added `https://dekorum.mixup.live/**` to Redirect URLs.
- Retained these exact Redirect URLs:

  ```text
  https://gfxstudio.mixup.live/**
  http://localhost:8000
  http://localhost:8000/**
  https://gfx-studio.onrender.com
  https://gfx-studio.onrender.com/**
  ```
- Added no wildcard `*.mixup.live` redirect.
- Kept the Magic Link template on `{{ .ConfirmationURL }}` without a hard-coded application hostname.
- Changed the SMTP sender display name from GFX Studio to Dekorum. The sender address, credentials, authentication mechanics, invite rules, and template structure were unchanged.
- Preserved `gfx-studio-staging` as the internal Supabase project name.

## Completed production verification

- Both canonical and compatibility `/api/health` endpoints returned `{"ok":true}`.
- `/api/auth/config` on both hosts reported `publicAppBaseUrl: https://dekorum.mixup.live`.
- The canonical host did not redirect to the compatibility host, and the compatibility host remained reachable.
- Fresh Magic Link authentication completed on the canonical origin and opened the existing account-owned Shows through Home.
- A saved Show opened outside Temporary mode, preserved its content, saved and reopened a bounded inline-text edit, and then saved and reopened the restored original text. The temporary Project writes were restored to the intended original state.
- Designer Add to Sequence created exactly one second row; Operator Preview, Program, and Output passed while preserving surface isolation. Reopening without saving the temporary Sequence addition restored the original single row, leaving no durable Sequence pollution.
- Direct Output passed on both hosts with the same session/query structure, no redirects, chromeless Program-only rendering, and successful refresh.
- The canonical Output URL passed in OBS, including Program updates, refresh, host switching, and default transparent compositing over a webcam source.
- Canonical and compatibility Output URLs passed in Wirecast with identical application behavior. A newly created Wirecast Web Page shot required Wirecast's **Transparent Background** option before compositing over the webcam; this was a Wirecast setup requirement, not an application defect.
- Sign out completed once. Home, Designer, and Operator returned to the private-preview boundary with no account-owned authoring exposed, while Output remained available and chromeless.
- The signed-out Request Access flow rendered correctly on the canonical host but was intentionally not submitted, avoiding any production invite update or administrative notification.
- Development Debug and Local Authority Diagnostics remained unavailable in production.

## Authentication and browser-storage boundary

Supabase sessions and browser storage are origin-scoped. A session on one hostname is not evidence of session transfer to another, and no token bridge or cross-origin storage migration exists. Account-owned Projects remain server-owned and become available after authentication.

The `gfxStudio:` browser-storage prefixes remain stable compatibility identifiers. Temporary work does not automatically transfer between origins and remains export-to-keep. Project schemas, `.gfxproject.json`, routes, API names, database identifiers, repository/package names, and other unchanged internal identifiers are not renamed by the hostname cutover.

## Output and compatibility policy

There is no redirect and no hostname-retirement date. Keep `gfxstudio.mixup.live` available for existing bookmarks and OBS, Wirecast, vMix, or other browser sources. Existing sources do not require immediate migration. New integrations should use `dekorum.mixup.live`.

Both supported Output forms remain direct, unauthenticated, chromeless, and Program-only:

```text
https://dekorum.mixup.live/?view=output&session=demo
https://gfxstudio.mixup.live/?view=output&session=demo
```

Do not remove the compatibility hostname, redirect either Output URL, remove retained Supabase redirect entries, or establish a retirement deadline without a separately authorized and verified change.

## Rollback and recovery guidance

If a future incident requires rollback:

1. Restore `APP_BASE_URL` to `https://gfxstudio.mixup.live`.
2. Keep the compatibility custom domain, DNS record, certificate, and Supabase redirect entries active.
3. Do not delete or rewrite user Projects, Project documents, session identifiers, or `gfxStudio:` browser-storage keys.
4. Return browser sources to the compatibility Output URL if needed.
5. Reverify health, fresh authentication, account Project Save/reopen, Designer-to-Output flow, sign-out isolation, and direct Output.
6. Record each provider change, observed result, and reversal without exposing secrets or user data.

Provider changes and rollback execution require separate authorization and live provider verification. This documentation closeout performs neither.

## Deferred work

Dashboard and marketing-link updates, telemetry, invite-lifecycle expansion, and broader infrastructure cleanup remain deferred. No redirect policy, compatibility retirement, or Phase 5 work begins through this record.
