# Pass 11P - Lightweight Telemetry Plan

## Summary

GFX Studio is now in trusted preview. Telemetry should be lightweight, privacy-conscious, and focused on workflow validation, not surveillance or content capture.

## September 2026 Superseding Decision

The broad event ideas below remain historical planning and are not the current implementation direction. They are superseded by the bounded Dekorum anonymous reopen telemetry foundation in `DEKORUM_ANONYMOUS_TELEMETRY_DEPLOYMENT.md`.

The current foundation is explicit opt-in and off by default. It permits one attempt per eligible top-level authenticated authoring document at exact `https://dekorum.mixup.live`. The payload contains only a random origin-scoped installation UUID, application version `0.1.0`, build `1`, and tier `free`. It collects no action, feature, route, duration, error, identity, account, invite, Project, session, creative content, Output, device, network, or Private Preview status data.

Its Worker and summary-only D1 are isolated from Private Preview access administration, A-B Roll, Supabase, Projects, and every existing database and token. Gates A, B, and C are complete. The opt-in application and isolated ingestion foundation are live in production with writes intentionally enabled; the first legitimate anonymous summary and returning-installation behavior passed production smoke. Consent remains off by default and reversible. Aggregate dashboard presentation and every broader analytics idea below remain separate, deferred work. See `DEKORUM_ANONYMOUS_TELEMETRY_PRODUCTION_CLOSEOUT.md`; the Gate A/B checkpoint preserves the earlier writes-disabled infrastructure state. Do not implement any candidate event listed later in this historical document without a separately authorized privacy and product decision.

This pass does not implement telemetry instrumentation, analytics SDKs, databases, event pipelines, persistence, auth, accounts, billing, AI, OGraf, social comments, NDI, WebM support, multi-output routing, or Fast Access Key assignment.

## Telemetry Thesis

During trusted preview, telemetry should help answer whether users can reach the app, understand the three-surface workflow, create a graphic, operate it live, and export/keep work without capturing private show content.

## Questions Telemetry Should Answer

### Reach / Launch

- Did users reach the landing page?
- Did they open the Render preview?
- Did health/cold start block them?
- Did the app load successfully?

### Product Comprehension

- Did they start at Home?
- Did they open Designer, Operator, and Output?
- Did they understand the three-surface model?

### Design Workflow

- Did they create a Show?
- Did they create or edit a graphic?
- Did they add text, shape, or image layers?
- Did they save/reuse graphics?
- Did they export a `.gfxproject.json` file?

### Live Operation Workflow

- Did they add graphics to Sequence?
- Did they Load to Preview?
- Did they Take to Program?
- Did they open Output?
- Did they Clear or Swap?
- Did Output receive Program state?

### Retention / Usefulness

- Did they return later?
- Did they import a previous `.gfxproject.json`?
- Did they create more than one Show?
- Did they perform an end-to-end workflow more than once?

### Reliability

- Did errors happen?
- Did API calls fail?
- Did session state disappear unexpectedly?
- Did browser/route load fail?
- Did Render cold start or sleep impact the experience?

## What Not To Track In Trusted Preview

Do not capture:

- graphic text contents
- lower-third names/titles
- uploaded image contents or data URLs
- exported project JSON contents
- imported project file contents
- exact user/customer show names
- private stream/chat content
- IP addresses beyond host/server defaults unless unavoidable
- emails or personally identifying info unless a tester voluntarily provides it
- production/customer assets
- keystrokes or raw input
- screen recordings without consent

## Event Categories To Consider Later

These are future candidate event names only. They are not implemented in this pass.

- `app_loaded`
- `route_viewed`
- `health_check_failed`
- `show_created`
- `show_renamed`
- `project_imported`
- `project_exported`
- `graphic_created`
- `graphic_duplicated`
- `layer_added`
- `image_upload_attempted`
- `image_upload_failed`
- `sequence_item_added`
- `preview_loaded`
- `program_taken`
- `program_cleared`
- `output_opened`
- `error_reported`
- `trusted_feedback_submitted`

Safe properties to consider:

- session id or anonymized session id
- route/view
- browser family/version if available
- OS family if available
- timestamp
- app version/commit if available
- counts only, not content
- error code/message category, not raw user content

## Minimal Trusted-Preview Implementation Idea

Do not add an analytics SDK yet unless explicitly chosen.

Possible first implementation later:

- server-side lightweight event endpoint such as `/api/events`
- logs to stdout if ephemeral Render logs are enough for the question
- simple append-only file only if Render persistence implications are understood
- no code telemetry until 3-5 testers have provided structured feedback

Recommended near-term path:

1. Use structured tester feedback.
2. Use manual smoke notes.
3. Capture blockers in GitHub issues.
4. Add minimal event logging only if feedback volume grows or broader beta requires it.

## Privacy / Consent Posture

- Trusted testers should be told if telemetry is added.
- Landing/app copy should disclose preview telemetry before broader beta.
- Avoid hidden analytics in early trusted preview.
- Use aggregate workflow counts, not content.
- Add opt-out or a no-telemetry mode before broader beta if practical.
- Do not upload sensitive customer assets to staging.

## Decision Points Before Implementation

- Do we need telemetry before 3-5 trusted testers?
- Is manual feedback enough for now?
- Where will events be stored?
- How long are events retained?
- What is the app version/commit identifier?
- How do we avoid storing creative/content data?
- Do we need a privacy-policy update before adding analytics?
- Is telemetry server-side, client-side, or both?

## Sprint 1 Recommendation

For Sprint 1, use structured feedback and GitHub issues first.

Plan telemetry now. Do not implement event collection until a clear need emerges or before broader beta. If telemetry is implemented, start with route/workflow event counts and errors only.

Suggested Sprint 1 sequence:

1. Keep using the staging smoke checklist.
2. Capture Oscar trusted-preview feedback in a structured form.
3. Convert blockers or repeated confusion into GitHub issues.
4. Review whether manual notes answer the key funnel questions.
5. Decide whether a minimal event endpoint is needed before inviting broader beta testers.

## Final Recommendation

Treat telemetry as a product-learning tool, not a tracking system.

Do not implement telemetry for the first trusted tester unless manual feedback proves insufficient. Before broader beta, decide consent, storage, retention, and safe event properties. If code telemetry is added later, start with aggregate workflow events and reliability errors, never creative content.
