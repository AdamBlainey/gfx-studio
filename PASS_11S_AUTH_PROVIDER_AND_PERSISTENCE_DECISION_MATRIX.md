# Pass 11S - Auth Provider And Persistence Decision Matrix

## Summary

GFX Studio needs a narrow auth/access path before wider beta. The decision is not just "which auth provider?" It is also whether the beta can remain export-only, or whether account-owned project persistence is required before inviting a broader cohort.

This is a planning and research document only. It does not implement auth, login, accounts, invites, referrals, billing, entitlements, telemetry, persistence, production storage, app behavior changes, Render config changes, landing page changes, OGraf, AI, comments/social, WebM/video, NDI, multi-output, Fast Access Keys, or archive changes.

Current public preview facts:

- Landing page: `https://mixup.live/gfx-studio/`
- Render app: `https://gfx-studio.onrender.com`
- Design / Operator / Output public smoke passed.
- Oscar has been invited as a trusted preview tester.
- Oscar reported one Designer toolbar layout issue, currently parked pending `.gfxproject.json` and environment details.
- Will/H2R roadmap feedback is captured.
- Telemetry is planned, not implemented.
- Future telemetry display should live on `dash.mixup.live`.
- `.gfxproject.json` export remains the keep-work path.

## Decision To Make

`What is the minimum auth + storage architecture that lets us invite a wider beta cohort without pretending GFX Studio is production-complete?`

The answer should preserve the strategic path from 11R:

`Trusted preview -> auth/access posture -> wider beta cohort -> telemetry/dashboard -> paid/referral loops later`

Auth should not imply persistence until persistence exists.

## Decision Criteria

- speed to beta
- low maintenance burden
- invite-only access support
- passwordless/magic-link support
- Google OAuth support, if useful
- account identity clarity
- account-owned Show/project persistence path
- object/file storage path for future assets
- migration path away if needed
- telemetry/event association path
- `dash.mixup.live` integration path
- privacy and consent posture
- cost predictability
- lock-in risk
- local developer simplicity
- fit with current Node/Render app
- fit with future MixUp ecosystem

## Provider Options

Provider feature details change. This matrix avoids pricing/free-tier claims and should be rechecked against official provider docs before an implementation choice is finalized.

Reference docs checked for this planning pass:

- Firebase Authentication, Cloud Firestore, and Cloud Storage docs
- Supabase Auth, Postgres/RLS, and Storage docs
- Clerk user-management/invitation docs
- Auth0 passwordless and Organizations docs

### Firebase

Relevant pieces:

- Firebase Authentication
- Cloud Firestore or Realtime Database
- Cloud Storage for Firebase
- Google ecosystem integration

Strengths:

- fast path to auth plus document-style project JSON storage
- good fit if `.gfxproject.json` Project data is stored as documents/blobs early
- Google OAuth and common auth flows are well-trodden
- Cloud Storage path exists for future media/assets
- strong Google ecosystem fit if that becomes important

Weaknesses:

- document-style modeling can make future relational questions less natural
- security rules require careful design
- migration away from Firebase data patterns can be work
- local Node/Render app can integrate, but Firebase may pull architecture toward Google services

Fit for GFX Studio:

Firebase is a strong speed candidate if the first persistence model is account-owned Project JSON and object storage later. It is less ideal if SQL queryability, row-level project ownership, or future MixUp data dashboards are the near-term priority.

### Supabase

Relevant pieces:

- Supabase Auth
- Postgres
- Row Level Security
- Supabase Storage

Strengths:

- account-owned Projects/Shows map naturally to Postgres tables
- Row Level Security can express account ownership boundaries
- JSONB can store current `.gfxproject.json` Project data while leaving room for later normalization
- SQL queryability helps future beta metrics, admin review, and `dash.mixup.live`
- Storage path exists for future assets
- migration story is more conventional because Postgres is portable

Weaknesses:

- requires SQL/RLS discipline
- more schema choices up front than pure document storage
- auth UI polish may require more app work than a dedicated auth frontend provider
- careless RLS policies are dangerous

Fit for GFX Studio:

Supabase is the strongest first candidate if account-owned project persistence is near-term important. It can support minimal JSONB persistence first and fuller relational models later.

### Clerk

Relevant pieces:

- polished auth/user management
- invitation/onboarding flows
- possible organization/team concepts later

Strengths:

- excellent candidate for fast, polished account identity
- invite/beta gating can be modeled cleanly
- good user-management UX can reduce auth implementation burden
- can pair with a separate Postgres/Supabase/Firebase persistence layer

Weaknesses:

- does not by itself decide where Projects, assets, and telemetry live
- likely still needs separate database and storage choices
- two-provider architecture can increase integration surface
- future billing/entitlement/referral loops still require deliberate design

Fit for GFX Studio:

Clerk is a strong runner-up if speed and polished auth are more important than choosing the data layer at the same time. It is not a complete auth + persistence answer by itself.

### Auth0

Relevant pieces:

- mature authentication
- passwordless flows
- organization-oriented access models

Strengths:

- mature and flexible auth platform
- good enterprise/security story
- supports more complex identity and organization scenarios
- can fit if future broadcaster/team/customer enterprise requirements become dominant

Weaknesses:

- can be heavier than needed for an early wider beta
- likely still needs separate project database and asset storage
- may increase configuration and maintenance burden for a small beta
- could overfit enterprise needs before product-market learning

Fit for GFX Studio:

Auth0 is not the first recommendation unless there is a specific enterprise/security/customer reason. It is credible, but likely more complex than the smallest sane beta path.

### Custom Magic-Link Auth

Relevant pieces:

- own invite/login flow
- email delivery
- token generation and expiration
- session cookies
- account records
- security maintenance

Strengths:

- maximum control
- can be tightly scoped to the product's needs
- avoids third-party auth lock-in

Weaknesses:

- high maintenance burden
- email deliverability and token security are easy to underestimate
- account recovery, session security, rate limits, audit logs, abuse prevention, and support become product work
- distracts from trusted preview and beta learning

Fit for GFX Studio:

Custom auth is probably not the first choice unless intentionally constrained by a future strategic requirement. Avoid building authentication primitives while trying to learn from beta users.

### Temporary Password Gate / Invite Code Bridge

Relevant pieces:

- shared preview password
- simple access code
- possibly a small allowlist without full account identity

Strengths:

- fastest bridge for a tiny cohort
- can reduce accidental public traffic
- low initial effort

Weaknesses:

- no real identity
- poor telemetry/account mapping
- access can be shared
- does not establish Show ownership
- can become permanent by accident

Fit for GFX Studio:

Acceptable only as a temporary bridge for a tiny trusted cohort. It is not enough for real beta learning.

## Persistence Options

### Export-Only Beta

`.gfxproject.json` remains the keep-work path.

Pros:

- no storage implementation
- fastest path to a few trusted testers
- keeps current system honest
- avoids premature schema lock-in

Cons:

- poor return-user experience
- easy for testers to lose work
- no account-owned library
- telemetry cannot connect Project lifecycle meaningfully
- not credible for a wider beta unless messaging is extremely clear

Recommendation:

Acceptable for 3-10 trusted testers only. Not recommended as the wider beta foundation.

### Account-Owned Project Metadata + JSON Blob

Account owns Project/Show records. The current `.gfxproject.json` schema is stored as a document, JSONB column, or blob.

Pros:

- small persistence step
- preserves current Project schema and import/export boundary
- gives testers a private account-owned Show list
- lets export remain available
- works with Supabase JSONB, Firebase documents, or object/blob storage
- avoids prematurely normalizing every layer and asset field

Cons:

- asset storage still needs a plan
- querying deep graphic/layer details is limited unless using JSONB carefully
- migration/repair/versioning still needs discipline
- collaborative editing is not solved

Recommendation:

Best stepping stone for wider beta if implementation effort is acceptable.

### Full Relational Project Model

Projects, Shows, Graphics, Layers, Assets, Sequences, and Events are normalized into tables.

Pros:

- strongest queryability
- better foundation for collaboration, permissions, analytics, and admin tools
- clear object ownership

Cons:

- much more upfront work
- higher migration burden
- risk of premature schema lock-in while Designer/Operator concepts are still evolving
- likely delays wider beta

Recommendation:

Defer. Use the 10B schema to guide future normalization, but do not normalize the whole layer graph before beta unless a hard requirement appears.

### Object/File Storage For Assets

Uploaded images and future media assets move from session/data URL style to object storage/CDN-backed references.

Pros:

- needed for production media libraries
- avoids giant project JSON files
- enables thumbnails, asset reuse, and versioning
- supports future WebM/video import work

Cons:

- introduces upload limits, scanning/safety, storage billing, deletion semantics, and broken-reference handling
- not required for a first auth gate if uploads remain constrained/session-local

Recommendation:

Plan it now, implement before promising persistent uploaded media. Do not promise production media storage until object/file storage exists.

## Recommended Architecture Options

### Option 1 - Fastest Invite-Only Gate

- simple password gate or provider auth
- no durable persistence
- export-only
- suitable for 3-10 trusted testers

Pros:

- fastest access control
- lowest implementation burden

Cons:

- not ideal for wider beta
- still no saved account-owned work
- weak telemetry/account value if using only a gate

### Option 2 - Auth First, Persistence Shortly After

- provider auth with invite allowlist
- account identity exists
- export-to-keep remains honest fallback
- project persistence is the next pass

Pros:

- establishes identity quickly
- supports consent and future telemetry association
- can start invite-only beta in a controlled way

Cons:

- login can imply saved work even if copy says otherwise
- users may be frustrated by accounts without saved projects
- persistence pressure arrives immediately

### Option 3 - Auth + Minimal Account-Owned Project Persistence

- provider auth
- invite allowlist
- basic Projects/Shows owned by account
- store current Project JSON as document/blob/JSONB
- export remains available

Pros:

- best candidate for wider beta
- aligns identity with Show ownership
- preserves `.gfxproject.json` portability
- keeps Preview/Program runtime separate from saved Project source
- creates a path to safe telemetry and `dash.mixup.live`

Cons:

- more implementation than an auth-only gate
- provider/schema decision matters more
- asset persistence still needs careful scope

## Specific Recommendation

Recommended path:

`Option 3 if wider beta means more than a handful of testers; Option 2 only if the cohort stays very small and clearly export-only.`

Chosen first candidate:

- Supabase, if account-owned project persistence is near-term important.

Why:

- Supabase Auth plus Postgres/RLS gives a coherent account ownership boundary.
- The current Project schema can be stored as JSONB first without breaking `.gfxproject.json` export/import.
- Postgres gives a clearer path to beta metrics, admin review, future `dash.mixup.live` aggregation, and eventual normalized Project/Show tables.
- Supabase Storage gives a future asset storage path without making asset persistence part of the first auth decision.

Runner-up:

- Clerk, if the fastest polished auth layer is more important than choosing the persistence layer immediately.

Why:

- Clerk is strong for user management and invitations.
- It may reduce auth UI/product friction.
- It still needs a separate data/storage decision for Projects and assets.

Other viable path:

- Firebase, if Google ecosystem speed is preferred and document-style Project JSON storage is acceptable.

Avoid initially:

- custom auth, unless intentionally constrained
- Auth0, unless a specific enterprise/security reason appears
- temporary password gate as anything more than a tiny-cohort bridge

Decision still open:

- Does wider beta require account-owned persistence before invitations go out, or can the next small cohort remain export-only?
- Is Supabase acceptable as the first account-owned Project store, or should auth be separated from persistence with Clerk?
- How soon must uploaded image assets persist beyond `.gfxproject.json` and current data URL/session behavior?

What would change the decision:

- If Adam wants fastest polished login with minimal database commitment, Clerk moves up.
- If Google/Firebase ecosystem integration becomes more important than SQL/RLS, Firebase moves up.
- If a partner requires enterprise identity controls, Auth0 should be reconsidered.
- If beta remains only 3-5 trusted testers, Option 2 or a temporary bridge may be enough.

## Invite / Referral Note

The Gmail-style invite/referral/free-month loop is future.

It should not affect the first auth provider choice except requiring future invite attribution and entitlements.

Do not implement referral rewards before:

- billing/Stripe exists
- entitlement logic exists
- fraud/abuse rules exist
- invite attribution exists
- account deletion/privacy model exists
- support burden is understood

## Telemetry / dash.mixup.live Relationship

After auth, safe telemetry can associate aggregate workflow events with tester/account ids.

GFX Studio should not display an analytics dashboard internally at first. `dash.mixup.live` should eventually display beta metrics.

Metrics should track:

- counts
- routes
- workflow steps
- errors

Metrics should not track:

- graphic text
- uploaded media contents
- `.gfxproject.json` contents
- data URLs
- show names
- chat contents
- raw inputs
- keystrokes

Authentication improves telemetry quality but does not remove the need for consent/disclosure.

## Data Model Implications

Minimum conceptual objects if Option 3 is chosen:

- User
- Invite
- Project/Show
- Project JSON or latest export blob
- Optional Event
- Optional Asset metadata later

Important boundaries:

- Preview and Program runtime state should probably remain runtime/session state, not saved project source.
- `.gfxproject.json` remains the portable source format.
- Persisted Project/Show should not break export/import.
- Asset storage should be planned before production media promises.
- Session ids are not security boundaries.

Possible first Supabase-style shape:

- `users` or provider-managed auth users
- `invites`
- `projects`
- `project_versions` or latest `project_json`
- `events` later, content-free
- `assets` later, metadata first and object storage when scoped

Do not normalize Graphics/Layers/Assets into full relational tables before the first persistence pass unless a specific query requirement appears.

## Security / Privacy Notes

- session ids are not security boundaries
- public URLs should not expose private work
- invite links/codes should be bound to email or account where possible
- do not store creative content in telemetry
- do not imply saved work before persistence exists
- expose preview limitations clearly
- keep `.gfxproject.json` export visible until durable storage is real
- do not upload sensitive customer assets to staging

## Recommended Next Pass

### Recommended next pass

`11T - Minimal Auth + Account-Owned Project Persistence Implementation Plan`

This should still be a plan before code unless Adam explicitly scopes implementation. It should decide:

- provider choice
- auth route/entry behavior
- invite allowlist model
- whether Project JSON is stored in Postgres JSONB, document storage, or object/blob storage
- how `.gfxproject.json` export/import stays portable
- what copy discloses about preview limitations
- what telemetry consent language is needed later

## Final Recommendation

Choose the smallest architecture that lets a broader beta cohort have identity and a private Show boundary without pretending the product is production-complete.

For more than a handful of testers, the best path is likely:

`Supabase Auth + invite allowlist + account-owned Project JSON persistence + export remains available`

Use Clerk as the runner-up if polished auth speed matters more than integrated persistence. Keep Firebase as a viable document-style alternative. Avoid custom auth and avoid referral/free-month mechanics until billing and entitlement foundations exist.
