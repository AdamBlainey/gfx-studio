# Pass 11R - Auth Access Posture Plan

## Summary

GFX Studio needs an auth/access posture before a wider beta cohort. The goal is not full SaaS infrastructure on day one; it is controlled access, tester identity, privacy/telemetry posture, and a clear boundary around temporary/export-based work.

This pass does not implement auth, login, accounts, invites, referral rewards, billing, entitlements, telemetry instrumentation, durable persistence, workspaces, production storage, OGraf, social integrations, NDI, WebM/video support, multi-output routing, Fast Access Key assignment, landing page changes, Render config changes, or app behavior changes.

## Strategic Path

`Trusted preview -> auth/access posture -> wider beta cohort -> telemetry/dashboard -> paid/referral loops later`

Trusted preview proves the public workflow:

- the MixUp landing page at `https://mixup.live/gfx-studio/` can hand testers to the app
- the Render app at `https://gfx-studio.onrender.com` loads
- Design / Operator / Output smoke passes
- Oscar and other trusted testers can provide structured feedback
- `.gfxproject.json` export remains the keep-work path

Auth/access makes a wider beta manageable:

- testers have identity
- entry is controlled
- preview limitations are visible
- session and Show ownership expectations are clear
- future telemetry can be consented to and associated with tester/account-level aggregate workflow data

Telemetry and dashboarding become more useful after auth. Future telemetry display should live on `dash.mixup.live`, not inside GFX Studio at first.

Paid/referral loops come later. A Gmail-style invite loop where an existing user invites someone, the invited user creates an account, and the inviter receives a free month or credit requires billing, entitlements, attribution, abuse prevention, privacy posture, and support planning.

## What Auth Must Solve First

- who can enter the app
- whether access is invite-only
- how a tester identity is represented
- how a tester gets from the landing page to the app
- whether a tester can return to the same account/session
- how session URLs work after login
- whether Shows belong to accounts yet
- whether export-to-keep remains the storage fallback
- how to prevent public anonymous traffic from becoming unmanageable
- how to disclose preview limitations
- how to support future telemetry consent

## What Auth Does Not Need To Solve Immediately

- paid billing
- referral rewards
- free-month credits
- teams/workspaces
- roles/permissions
- full production project library
- production asset storage
- public self-serve signup
- OAuth integrations beyond basic login if not needed
- admin dashboard beyond simple allowlist/invite posture
- real-time collaboration

## Candidate Access Models

### Model A - Shared Preview Link Only

This is the current state.

Pros:

- simplest possible public preview
- no auth implementation
- enough for a very small trusted preview

Cons:

- no identity
- no tester boundary
- weak telemetry association
- session URLs can be copied
- risky for wider beta
- no clear account/session ownership

### Model B - Password-Protected Preview

A single shared password or simple gate sits in front of the preview.

Pros:

- fast bridge
- less open than a public link
- may be enough for a tiny temporary cohort

Cons:

- weak identity
- poor telemetry association
- password sharing is likely
- does not teach much about account/session boundaries
- not enough for cohort learning if beta grows

### Model C - Invite-Code Access

User enters email/invite code, optionally creating lightweight identity.

Pros:

- beta-control friendly
- can limit access without full billing/workspace infrastructure
- invite records can support tester management
- may pair with structured feedback intake

Cons:

- still needs a backend/account decision
- invite codes can be shared unless bound to email/account
- can become a parallel auth system if not planned carefully
- may not be enough for future persistence or telemetry identity

### Model D - Account Login With Invite Allowlist

Email/passwordless magic link or OAuth plus invite allowlist.

Pros:

- strong enough for wider beta
- supports tester identity
- supports future telemetry consent and aggregate workflow metrics
- creates a path toward account-owned Shows and future persistence
- easier to explain than anonymous session URLs

Cons:

- more work than a simple gate
- requires provider/security decisions
- can imply persistence before persistence exists if copy is not careful
- needs clear data-loss/export fallback language

## Recommended First Beta Auth Posture

Favor Model D for wider beta planning, with Model B or Model C only as temporary bridges if speed demands it.

Recommended posture:

- invite-only beta
- account identity required before a broader cohort
- allowlist or invite table
- email-based login or magic-link style login preferred for low friction
- no paid billing at first
- no referral reward until billing/entitlements exists
- no public self-serve signup until data/storage/privacy posture is ready
- keep `.gfxproject.json` export as fallback until durable project storage exists
- make staging limitations visible

The first auth/access layer should make beta manageable. It should not pretend GFX Studio is fully production-ready.

## Session And Show Ownership Boundary

### Current

- anonymous session id in URL
- session-local / in-memory runtime
- local Home/Gateway can rehearse multiple Shows during one browser session
- export `.gfxproject.json` to keep work
- session ids are convenience routing, not security boundaries

### Wider Beta Minimum

- account owns beta access
- user can create/return to a private session or Show workspace
- export remains fallback if durable persistence is not ready
- session ids should not be treated as security boundaries
- public URLs should not expose private work
- Preview and Program remain runtime snapshots, not saved editable source

### Later

- durable Show/project storage
- production asset storage
- account library
- workspaces/teams
- roles
- billing/entitlements

Decision question:

Do we require durable project storage before inviting a wider beta cohort?

Recommended answer:

- For a very small cohort, export-only may be acceptable if clearly disclosed.
- For a wider cohort, basic account-owned project persistence is likely needed soon after or alongside auth.
- Do not promise durable work unless it exists.

## Telemetry After Auth

Once auth exists, telemetry can associate aggregate workflow events with a tester/account. This should help answer whether users can reach the app, understand Home / Designer / Operator / Output, create a graphic, operate it, export/import work, and recover from errors.

Telemetry principles:

- display should be on `dash.mixup.live`, not inside GFX Studio initially
- track route/workflow/error counts, not creative content
- do not capture graphic text, uploaded assets, `.gfxproject.json` contents, data URLs, chat contents, raw inputs, or keystrokes
- consent/disclosure should happen before event collection
- telemetry should not block the first auth plan

## Invite / Referral Loop Later

A Gmail-style invite/referral loop could be valuable later:

- existing user invites another user
- accepted invite creates an account
- inviter receives a free month or credit

This may help beta growth and paid conversion, but it is not Sprint 1 auth scope.

Defer until:

- billing/Stripe exists
- entitlements exist
- fraud/abuse rules exist
- invite attribution exists
- account deletion/privacy model exists
- support burden is understood

Do not use referral/free-month language on the landing page until the mechanics are real.

## Minimum Wider-Beta Readiness Checklist

- public path smoke passes
- auth/access posture chosen
- invite-only entry works or is explicitly scoped
- privacy/telemetry posture decided
- export-to-keep language visible
- account/session boundary defined
- support/feedback intake defined
- `dash.mixup.live` telemetry direction documented
- no public self-serve claims before ready
- Oscar/trusted feedback reviewed
- Will/H2R roadmap feedback remains captured as roadmap evidence, not immediate scope creep

## Recommended Next Implementation Sequence

Planning recommendation only:

1. Decide auth provider/approach.
2. Decide whether beta requires account-owned persistence.
3. Add invite-only access gate.
4. Add tester identity.
5. Add clear preview limitations.
6. Add structured feedback capture.
7. Add minimal telemetry event collection if needed.
8. Display aggregate beta metrics on `dash.mixup.live`.
9. Later add billing/entitlements/referral credits.

## Non-Goals

- do not implement auth in this pass
- do not implement billing/referrals
- do not implement telemetry
- do not imply production persistence
- do not weaken session-local/export-to-keep honesty
- do not implement account-owned persistence in this pass
- do not implement workspaces/teams
- do not implement Operator Include in Show filtering
- do not implement H2R-inspired roadmap modules

## Final Recommendation

Use auth/access posture as the bridge between trusted preview and a wider beta cohort.

The safest near-term path is:

`Trusted preview -> auth/access posture -> wider beta cohort -> telemetry/dashboard -> paid/referral loops later`

Keep the beta invite-only, require account identity before a broad cohort, keep `.gfxproject.json` export as the honest keep-work path until persistence exists, and defer referral/free-month loops until billing, entitlements, attribution, and abuse prevention are planned.
