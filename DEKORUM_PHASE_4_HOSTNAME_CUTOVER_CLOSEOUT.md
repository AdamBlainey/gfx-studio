# Dekorum Phase 4 Hostname Cutover Closeout

## Outcome

Dekorum Phase 4 completed the production hostname cutover on September 12, 2026. The application source baseline was `5e15f462f73ad2814570628ea2c3bde06c3f10fb`; no Phase 4 source change was required.

```text
Canonical application:    https://dekorum.mixup.live
Compatibility hostname:   https://gfxstudio.mixup.live
Direct Render hostname:   https://gfx-studio.onrender.com
```

The compatibility and direct Render hostnames remain active. No redirect, retirement date, DNS removal, or redirect-allowlist removal was established.

## Configuration changes

All provider changes in this section were performed by the user on September 12, 2026.

### Cloudflare

- Added the `dekorum` CNAME targeting `gfx-studio.onrender.com`.
- Set the record to DNS-only/gray-cloud with Auto TTL.
- Confirmed that no `dekorum` AAAA record exists.
- Confirmed Full zone encryption mode.
- Changed no broader Cloudflare configuration.

### Render

- Added and verified `dekorum.mixup.live` as a custom domain.
- Confirmed an active certificate.
- Changed `APP_BASE_URL` from `https://gfxstudio.mixup.live` to `https://dekorum.mixup.live`.
- Saved only that environment-variable change and manually deployed.
- Confirmed the service live with `https://dekorum.mixup.live` as its primary URL and the retained domains available.
- Made no source change and no other intentional Render configuration change.

### Supabase and SMTP display identity

- Preserved `gfx-studio-staging` as the internal Supabase project name.
- Changed Site URL from `https://gfxstudio.mixup.live` to `https://dekorum.mixup.live`.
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
- Confirmed that the Magic Link template uses `{{ .ConfirmationURL }}` without a hard-coded application hostname.
- Changed the SMTP sender display name from GFX Studio to Dekorum.
- Left the sender address, credentials, authentication mechanics, invite rules, and email-template structure unchanged.
- A subsequent Magic Link displayed Dekorum and completed at the canonical hostname.

No credential, token, address, mail-routing header, message identifier, or production user record is included here.

## Reachability and canonical configuration

- `https://dekorum.mixup.live/api/health` and `https://gfxstudio.mixup.live/api/health` both returned `{"ok":true}`.
- `/api/auth/config` on both hosts reported `publicAppBaseUrl: https://dekorum.mixup.live`.
- The canonical hostname did not redirect to the compatibility hostname.
- The compatibility hostname remained independently reachable.
- Production exposed neither Development Debug nor Local Authority Diagnostics.

## Authentication result

Fresh Magic Link authentication succeeded on `dekorum.mixup.live`. The signed-in private-preview page identified Dekorum, **Continue to Studio** opened Home, existing saved Shows appeared, and account controls remained available. No stale GFX Studio application identity appeared in the tested flow.

Authentication cookies and browser sessions are origin-scoped. This evidence does not claim that a session transferred between hostnames; an earlier independent compatibility-host session may have remained present.

## Project persistence and data restoration

An account-owned saved Show opened on the canonical hostname outside Temporary mode with accurate existing content. A bounded inline-text edit saved and persisted through Home and reopen. The original text was then restored, saved, and confirmed again through Home and reopen. Designer positioning and persistence checks passed without errors or unexpected redirects.

The smoke performed temporary production Project writes. Every intentional content change was restored to its original intended state before closeout.

## Designer to Operator to Output

The saved Show initially contained one Sequence row. **Add to Sequence** created exactly one additional row, and Operator showed two rows. Load to Preview, Take to Program, and rendered Output all passed while Designer, Preview, Program, and Output remained isolated.

The Show was reopened without saving the temporary Sequence addition. Its Sequence returned to the original single row, so no durable Sequence pollution remained.

## Output compatibility and broadcast applications

Both direct Output URLs retained identical session/query structure, rendered without redirects, refreshed successfully, and remained chromeless and Program-only. Neither exposed navigation, account controls, diagnostics, or authoring UI.

```text
https://dekorum.mixup.live/?view=output&session=demo
https://gfxstudio.mixup.live/?view=output&session=demo
```

OBS loaded the canonical Output URL, rendered Program updates, passed refresh and host switching, and composited the Dekorum lower third over a webcam with a transparent background by default.

Wirecast loaded both the canonical and compatibility Output URLs, rendered Program updates, and passed refresh and host switching with identical application Output.

> A newly created Wirecast Web Page shot required Wirecast's **Transparent Background** option to be enabled before the lower third composited over the webcam. OBS transparency worked by default, and both Dekorum and compatibility URLs behaved identically.

This is a Wirecast setup note, not an application defect.

## Sign-out and access isolation

Sign out completed once. Protected Home, Designer, and Operator authoring returned to the private-preview authentication boundary, and no account-owned authoring remained exposed. Output stayed available, chromeless, and Program-only while signed out.

The signed-out Dekorum Request Access flow rendered with the correct product identity, canonical hostname, required fields, and no visible error or stale GFX Studio branding. The form was intentionally not submitted, so this phase made no live Request Access POST, invite update, or administrative notification.

## Compatibility commitments

- `dekorum.mixup.live` is canonical and should be used for new integrations.
- `gfxstudio.mixup.live` remains a supported compatibility hostname.
- Existing OBS, Wirecast, browser-source, and bookmark URLs do not require immediate migration.
- The direct Render hostname remains available.
- No redirect or compatibility-retirement date exists.
- Internal Render, Supabase, repository, route, environment, cache, schema, and database identifiers remain unchanged where compatibility requires them.
- Supabase sessions and browser storage remain origin-scoped; no cross-origin token or cache transfer is claimed or implemented.

## Remaining deferred work

Dashboard and marketing-link updates, telemetry, invite-lifecycle expansion, and broader infrastructure cleanup remain deferred. No hostname retirement, redirect project, or Phase 5 work begins through this closeout.

## Evidence boundary

The exact deployed Git revision was not independently verified because production exposes no trustworthy revision identifier. The observed provider configuration, health and auth configuration, fresh canonical-host authentication, Project persistence and restoration, live Designer-to-Output workflow, dual-host Output behavior, OBS and Wirecast results, sign-out isolation, and diagnostics exclusion establish the successful cutover without claiming more than the evidence proves.
