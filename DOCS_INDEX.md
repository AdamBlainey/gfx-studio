# Documentation Index

This index is the starting map for GFX Studio documentation. It does not move, rename, or replace any existing document paths.

## Start Here

Read these first when orienting in the repo:

- `README.md` - repo overview and current product status.
- `AGENTS.md` - agent operating rules and protected architecture boundaries.
- `PRODUCT_DIRECTION.md` - current product direction and roadmap boundaries.
- `KNOWN_RISKS.md` - active risks and safety boundaries.
- `WORKFLOW.md` - sprint and trusted-preview workflow.
- `SMOKE_TESTS.md` - current smoke checklist.
- `PASS_14_PROJECT_PERSISTENCE_CLOSEOUT.md` - current persistence and beta closeout.
- `DOC_CLEANUP_INVENTORY_AND_MOVE_PLAN.md` - cleanup inventory and future move plan.

## Current Beta / Persistence Context

Pass 14 is the current beta persistence baseline as of:

- `a1f3ed0` - Merge Pass 14 project persistence foundation.
- `542d67d` - Add Pass 14 persistence closeout.
- `827367b` - Add documentation cleanup inventory.

Most important current docs:

- `PASS_14_PROJECT_PERSISTENCE_CLOSEOUT.md`
- `PASS_14A_PROJECT_PERSISTENCE_ARCHITECTURE_PLAN.md`
- `PASS_14B_PROJECT_SCHEMA_API_RLS_FOUNDATION.md`
- `PASS_14F_I_PERSISTED_AUTHORING_SOURCE_OF_TRUTH_BOUNDARY.md`
- `PASS_14F_J_BLOCK_LOCAL_CACHED_AUTHORING_FIRST_PAINT.md`
- `PASS_14G_REQUEST_ACCESS_RESEND_NOTIFICATION.md`
- `PASS_14H_INVITE_SIGN_IN_COPY_CLARITY.md`

Current source-of-truth rules:

- `/api/projects` is the account-owned authoring source of truth.
- `/api/sessions` is runtime/live transport only.
- Preview, Program, and Output state must not be saved in Projects.
- Output remains Program-only and chrome-free.
- Request Access notifies `beta@mixup.live` via Resend when configured.

## Historical Pass Docs

Root `PASS_*.md` files are institutional memory. They explain why decisions were made and what was true at the time of each pass.

Older pass docs may contain stale claims that were correct when written. Do not treat an old pass doc as current behavior unless it is confirmed by `README.md`, `SMOKE_TESTS.md`, or `PASS_14_PROJECT_PERSISTENCE_CLOSEOUT.md`.

Do not delete historical pass docs casually. Some are directly referenced by tests, root docs, or other pass docs.

Historical docs should eventually move under `docs/pass-history/`, but Phase A intentionally leaves paths stable.

## Roadmap / Future Planning Docs

These are planning references, not necessarily implemented behavior:

- `DEKO_ROADMAP.md`
- `TRANSFORM_IMAGE_ROADMAP.md`
- `PASS_12A_DESIGNER_MULTI_SELECT_PLAN.md`
- `PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN.md`
- `PASS_11P_LIGHTWEIGHT_TELEMETRY_PLAN.md`
- `PASS_11Q_H2R_FEEDBACK_AND_BETA_AUTH_ROADMAP.md`

Use them for product direction and future scope, then verify current behavior in code, tests, `SMOKE_TESTS.md`, and current Pass 14 docs.

## Public Docs

Public-facing docs currently live under:

- `docs/public/GFX_STUDIO_RELEASE_NOTES.md`

Public docs should be reviewed separately before publishing. They should not overclaim production readiness, billing, teams, workspaces, or durable storage beyond what is actually deployed.

## Cleanup Plan

`DOC_CLEANUP_INVENTORY_AND_MOVE_PLAN.md` recommends a phased cleanup:

- Phase A: add this index and leave files in place.
- Phase B: move 18 unreferenced historical docs.
- Phase C: move referenced docs only with test/reference updates.
- Phase D: summarize or prune after beta feedback.

The goal is to improve discoverability before changing file paths.

## Rules For Future Cleanup

- Keep root operational docs stable unless they are deliberately re-scoped.
- Do not move test-referenced docs without updating tests.
- Do not move current Pass 14 beta docs until early beta feedback starts or the team deliberately re-scopes docs.
- Do not touch `archive/sports-timer-prototype`.
- Run `npm test`, `git diff --check`, and `git status --short archive/sports-timer-prototype` after docs changes.
