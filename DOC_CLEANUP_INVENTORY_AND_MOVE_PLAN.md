# Doc Cleanup Inventory And Move Plan

## Summary

This is a planning-only inventory for root repo documentation after Pass 14 merged into `main`.

No files were moved or deleted in this pass.

Current root markdown count:

- Root `*.md` files: 78
- Root `PASS_*.md` files: 68

The repo has two kinds of documentation:

- Operational docs that agents and humans should continue finding at the repo root.
- Accumulated pass/checkpoint docs that are useful institutional memory, but noisy at root.

The cleanup should be phased. Many pass docs are currently hard-coded in tests or linked from root docs; moving them without reference updates will break the suite.

## Root Docs To Keep

Keep these at root for now:

- `README.md`
- `AGENTS.md`
- `PRODUCT_DIRECTION.md`
- `KNOWN_RISKS.md`
- `WORKFLOW.md`
- `SMOKE_TESTS.md`
- `RELEASE_CHECKLIST.md`
- `ARCHIVE_NOTES.md`

Reasons:

- Agents are instructed to read several of them directly.
- Smoke/release workflows expect them at root.
- Tests currently assert several of these files and their references.
- `ARCHIVE_NOTES.md` documents archive handling and should stay easy to find while `archive/sports-timer-prototype` remains protected.

Do not move `.env.example`, package/config/source/test files, or anything inside `archive/sports-timer-prototype`.

## Proposed Target Structure

Recommended eventual structure:

```text
docs/
  active/
    README-index.md
    release-checklists/
  architecture/
    persistence/
    auth-security/
    runtime-output/
  beta/
    pass-14/
    hosted-smoke/
    tester-handoff/
  pass-history/
    pass-05/
    pass-06/
    pass-08/
    pass-09/
    pass-10/
    pass-11/
    pass-12/
    pass-13/
  roadmap/
    designer/
    operator/
    deko/
    assets/
  public/
```

`docs/public/` already exists and should remain the home for public-facing materials.

## Current Inventory By Purpose

### Active Product Docs

- `README.md`
- `AGENTS.md`
- `PRODUCT_DIRECTION.md`
- `KNOWN_RISKS.md`
- `WORKFLOW.md`
- `RELEASE_CHECKLIST.md`
- `ARCHIVE_NOTES.md`

### Active Smoke / Checklist Docs

- `SMOKE_TESTS.md`
- `PASS_10K_REHEARSAL_CHECKLIST_AND_BETA_GAPS.md`
- `PASS_14_PROJECT_PERSISTENCE_CLOSEOUT.md`

### Current Architecture / Security Docs

- `PASS_14A_PROJECT_PERSISTENCE_ARCHITECTURE_PLAN.md`
- `PASS_14B_PROJECT_SCHEMA_API_RLS_FOUNDATION.md`
- `PASS_14F_I_PERSISTED_AUTHORING_SOURCE_OF_TRUTH_BOUNDARY.md`
- `PASS_14F_J_BLOCK_LOCAL_CACHED_AUTHORING_FIRST_PAINT.md`
- `PASS_11Y_SUPABASE_JWT_VALIDATION_AND_INVITE_GATE.md`
- `PASS_13B_OBS_SAFE_OUTPUT_ACCESS.md`

### Pass 14 / Current Beta Docs

- `PASS_14A_PROJECT_PERSISTENCE_ARCHITECTURE_PLAN.md`
- `PASS_14B_PROJECT_SCHEMA_API_RLS_FOUNDATION.md`
- `PASS_14C_SIGNED_IN_HOME_PROJECT_LIST_WIRING.md`
- `PASS_14D_EXPLICIT_SAVE_DIRTY_STATE_AND_TOPBAR_CLEANUP.md`
- `PASS_14E_HOSTED_PERSISTENCE_ENABLEMENT_PLAN.md`
- `PASS_14F_HOSTED_PERSISTENCE_ENABLEMENT_SMOKE.md`
- `PASS_14F_D_SURFACE_FLASH_INVESTIGATION_PLAN.md`
- `PASS_14F_E_PERSISTED_SURFACE_LOADING_AND_SWITCH_CLEANUP.md`
- `PASS_14F_F_BLOCK_STALE_SESSION_FIRST_RENDER_FLASH.md`
- `PASS_14F_G_HOME_LAYOUT_AND_OPERATOR_RUNTIME_FLASH.md`
- `PASS_14F_I_PERSISTED_AUTHORING_SOURCE_OF_TRUTH_BOUNDARY.md`
- `PASS_14F_J_BLOCK_LOCAL_CACHED_AUTHORING_FIRST_PAINT.md`
- `PASS_14G_REQUEST_ACCESS_RESEND_NOTIFICATION.md`
- `PASS_14H_INVITE_SIGN_IN_COPY_CLARITY.md`
- `PASS_14_PROJECT_PERSISTENCE_CLOSEOUT.md`

### Historical Pass Docs

- `PASS_5A_PROJECT_GRAPHICS_PLAN.md`
- `PASS_5J_DEKO_FAST_ACTION_WORKFLOW_NOTES.md`
- `PASS_5K_OPERATOR_RUNDOWN_MODEL_PLAN.md`
- `PASS_6A_SURFACE_SEPARATION_UI_INVENTORY.md`
- `PASS_6B_DESIGNER_VISUAL_BROWSER_PLAN.md`
- `PASS_6C_OPERATOR_RUNDOWN_BROWSER_PLAN.md`
- `PASS_6D_LAYOUT_SEPARATION_PLAN.md`
- `PASS_6L_DESIGNER_STYLE_PRESETS_PLAN.md`
- `PASS_6Q_DIRECT_CANVAS_TEXT_EDITING_PLAN.md`
- `PASS_6U_DESIGNER_CONTEXTUAL_TOP_TOOLBAR_PLAN.md`
- `PASS_8A_OPERATOR_SEQUENCE_RUNDOWN_LAYOUT_PLAN.md`
- `PASS_8O_OPERATOR_CHECKPOINT.md`
- `PASS_8P_DESIGNER_CHECKPOINT.md`
- `PASS_9A_DESIGNER_TRANSFORM_HANDLES_PLAN.md`
- `PASS_9E_DESIGNER_SKEW_TILT_PLAN.md`
- `PASS_9I3_DRAG_REORDER_CONSISTENCY_PLAN.md`
- `PASS_10A_PROJECT_MANAGEMENT_PERSISTENCE_IA.md`
- `PASS_10B_PROJECT_SCHEMA_BOUNDARY_PLAN.md`
- `PASS_10I_PROJECT_GATEWAY_AND_SHOWS_PLAN.md`
- `PASS_11A_LOCAL_PROJECT_SHOW_GATEWAY_PLAN.md`
- `PASS_11D_LOCAL_MULTI_SHOW_LIST_PLAN.md`
- `PASS_11I_DEPLOYMENT_READINESS_PLAN.md`
- `PASS_11J_RENDER_STAGING_PREP.md`
- `PASS_11K_RENDER_STAGING_DEPLOYMENT.md`
- `PASS_11L_MIXUP_LANDING_HANDOFF_PLAN.md`
- `PASS_11N_FIRST_TWO_WEEK_SPRINT_PLAN.md`
- `PASS_11O_CROSS_PLATFORM_SHORTCUT_AUDIT.md`
- `PASS_11P_LIGHTWEIGHT_TELEMETRY_PLAN.md`
- `PASS_11Q_H2R_FEEDBACK_AND_BETA_AUTH_ROADMAP.md`
- `PASS_11R_AUTH_ACCESS_POSTURE_PLAN.md`
- `PASS_11S_AUTH_PROVIDER_AND_PERSISTENCE_DECISION_MATRIX.md`
- `PASS_11T_MINIMAL_AUTH_AND_PROJECT_PERSISTENCE_IMPLEMENTATION_PLAN.md`
- `PASS_11U_SUPABASE_ENVIRONMENT_AND_SCHEMA_PREP.md`
- `PASS_11V_DESIGNER_RESPONSIVE_LAYOUT_DIAGNOSIS.md`
- `PASS_11Z_LOCAL_SUPABASE_AUTH_SMOKE.md`
- `PASS_12A_SUPABASE_MAGIC_LINK_AND_CALLBACK.md`
- `PASS_12B_SUPABASE_AUTH_UX_SMOKE_POLISH.md`
- `PASS_12C_SUPABASE_INVITE_ALLOWLIST_DB_CHECK.md`
- `PASS_12D_SUPABASE_INVITE_LIVE_SMOKE.md`
- `PASS_12E_RENDER_INVITE_GATE_DEPLOYMENT_PREP.md`
- `PASS_12F_RENDER_INVITE_GATE_LIVE_SMOKE.md`
- `PASS_12G_INVITE_REQUEST_FLOW_PLAN.md`
- `PASS_12H_AUTH_GATE_REQUEST_ACCESS.md`
- `PASS_13D_AUTH_GATE_PRODUCT_FRAMING_POLISH.md`
- `PASS_13E_INVITE_FUNNEL_ADMIN_DASHBOARD.md`
- `PASS_13G_TRUSTED_PREVIEW_SURFACE_REPAIRS.md`
- `PASS_13H_DESIGNER_SAFETY_PACK.md`
- `PASS_13I_STATUS_COLORS_AND_SHAPE_CLARITY.md`

### Future Roadmap / Planning Docs

- `DEKO_ROADMAP.md`
- `TRANSFORM_IMAGE_ROADMAP.md`
- `PASS_12A_DESIGNER_MULTI_SELECT_PLAN.md`
- `PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN.md`
- `PASS_5A_PROJECT_GRAPHICS_PLAN.md`
- `PASS_11Q_H2R_FEEDBACK_AND_BETA_AUTH_ROADMAP.md`
- `PASS_11R_AUTH_ACCESS_POSTURE_PLAN.md`
- `PASS_11S_AUTH_PROVIDER_AND_PERSISTENCE_DECISION_MATRIX.md`

### Public Docs

- `docs/public/GFX_STUDIO_RELEASE_NOTES.md` exists outside root.
- No root public-facing markdown should be moved into `docs/public/` without a separate review.

### Uncertain / Risky Docs

- `PASS_14_PROJECT_PERSISTENCE_CLOSEOUT.md`: current closeout and beta handoff context. Keep root until beta feedback starts.
- `PASS_14B_PROJECT_SCHEMA_API_RLS_FOUNDATION.md`: unreferenced by tests, but current architecture context. Move only after a docs index exists.
- `PASS_14F_D_SURFACE_FLASH_INVESTIGATION_PLAN.md`: unreferenced by tests but related to current surface-loading history. Move only with neighboring 14F docs.
- `DEKO_ROADMAP.md` and `TRANSFORM_IMAGE_ROADMAP.md`: low inbound references, but roadmap-sensitive.

## Reference Map Summary

Reference classes:

- `test`: read directly by tests, usually with `readFileSync(new URL('../FILE.md', import.meta.url))`.
- `core`: referenced by root operational docs such as `README.md`, `KNOWN_RISKS.md`, `PRODUCT_DIRECTION.md`, `WORKFLOW.md`, `SMOKE_TESTS.md`, or `RELEASE_CHECKLIST.md`.
- `pass-only`: referenced only by other `PASS_*.md` docs.
- `unreferenced`: no inbound references found outside itself.

| File | Purpose | Reference class | Move classification |
| --- | --- | --- | --- |
| `AGENTS.md` | active product docs | core | keep at root |
| `ARCHIVE_NOTES.md` | active product docs | core | keep at root |
| `DEKO_ROADMAP.md` | roadmap | unreferenced | do not move / uncertain |
| `KNOWN_RISKS.md` | active risk docs | test + core | keep at root |
| `PRODUCT_DIRECTION.md` | active product docs | test + core | keep at root |
| `README.md` | active product docs | test | keep at root |
| `RELEASE_CHECKLIST.md` | active checklist | unreferenced | keep at root |
| `SMOKE_TESTS.md` | active smoke docs | test + core + pass-only | keep at root |
| `TRANSFORM_IMAGE_ROADMAP.md` | roadmap | core | move only with reference updates |
| `WORKFLOW.md` | active workflow docs | test + core | keep at root |
| `PASS_5A_PROJECT_GRAPHICS_PLAN.md` | historical + roadmap | core | move only with reference updates |
| `PASS_5J_DEKO_FAST_ACTION_WORKFLOW_NOTES.md` | historical | unreferenced | safe to move now |
| `PASS_5K_OPERATOR_RUNDOWN_MODEL_PLAN.md` | historical | unreferenced | safe to move now |
| `PASS_6A_SURFACE_SEPARATION_UI_INVENTORY.md` | historical | unreferenced | safe to move now |
| `PASS_6B_DESIGNER_VISUAL_BROWSER_PLAN.md` | historical | unreferenced | safe to move now |
| `PASS_6C_OPERATOR_RUNDOWN_BROWSER_PLAN.md` | historical | unreferenced | safe to move now |
| `PASS_6D_LAYOUT_SEPARATION_PLAN.md` | historical | unreferenced | safe to move now |
| `PASS_6L_DESIGNER_STYLE_PRESETS_PLAN.md` | historical | unreferenced | safe to move now |
| `PASS_6Q_DIRECT_CANVAS_TEXT_EDITING_PLAN.md` | historical | unreferenced | safe to move now |
| `PASS_6U_DESIGNER_CONTEXTUAL_TOP_TOOLBAR_PLAN.md` | historical | unreferenced | safe to move now |
| `PASS_8A_OPERATOR_SEQUENCE_RUNDOWN_LAYOUT_PLAN.md` | historical | unreferenced | safe to move now |
| `PASS_8O_OPERATOR_CHECKPOINT.md` | historical | unreferenced | safe to move now |
| `PASS_8P_DESIGNER_CHECKPOINT.md` | historical | unreferenced | safe to move now |
| `PASS_9A_DESIGNER_TRANSFORM_HANDLES_PLAN.md` | historical | unreferenced | safe to move now |
| `PASS_9E_DESIGNER_SKEW_TILT_PLAN.md` | historical | unreferenced | safe to move now |
| `PASS_9I3_DRAG_REORDER_CONSISTENCY_PLAN.md` | historical | unreferenced | safe to move now |
| `PASS_10A_PROJECT_MANAGEMENT_PERSISTENCE_IA.md` | historical | unreferenced | safe to move now |
| `PASS_10B_PROJECT_SCHEMA_BOUNDARY_PLAN.md` | historical | unreferenced | safe to move now |
| `PASS_10I_PROJECT_GATEWAY_AND_SHOWS_PLAN.md` | historical | test | move only with test/reference updates |
| `PASS_10K_REHEARSAL_CHECKLIST_AND_BETA_GAPS.md` | active checklist | test + core | move only with test/reference updates |
| `PASS_11A_LOCAL_PROJECT_SHOW_GATEWAY_PLAN.md` | historical | test + core | move only with test/reference updates |
| `PASS_11D_LOCAL_MULTI_SHOW_LIST_PLAN.md` | historical | test | move only with test/reference updates |
| `PASS_11I_DEPLOYMENT_READINESS_PLAN.md` | historical deployment | test + core | move only with test/reference updates |
| `PASS_11J_RENDER_STAGING_PREP.md` | historical deployment | test + core | move only with test/reference updates |
| `PASS_11K_RENDER_STAGING_DEPLOYMENT.md` | historical deployment | test + core | move only with test/reference updates |
| `PASS_11L_MIXUP_LANDING_HANDOFF_PLAN.md` | historical | test + core | move only with test/reference updates |
| `PASS_11N_FIRST_TWO_WEEK_SPRINT_PLAN.md` | historical sprint | test + core | move only with test/reference updates |
| `PASS_11O_CROSS_PLATFORM_SHORTCUT_AUDIT.md` | historical + current shortcut context | test + core | move only with test/reference updates |
| `PASS_11P_LIGHTWEIGHT_TELEMETRY_PLAN.md` | future telemetry | test + core | move only with test/reference updates |
| `PASS_11Q_H2R_FEEDBACK_AND_BETA_AUTH_ROADMAP.md` | roadmap | test + core | move only with test/reference updates |
| `PASS_11R_AUTH_ACCESS_POSTURE_PLAN.md` | roadmap/security | test + core | move only with test/reference updates |
| `PASS_11S_AUTH_PROVIDER_AND_PERSISTENCE_DECISION_MATRIX.md` | architecture/security | test + core | move only with test/reference updates |
| `PASS_11T_MINIMAL_AUTH_AND_PROJECT_PERSISTENCE_IMPLEMENTATION_PLAN.md` | architecture/security | test + core | move only with test/reference updates |
| `PASS_11U_SUPABASE_ENVIRONMENT_AND_SCHEMA_PREP.md` | architecture/security | test + core | move only with test/reference updates |
| `PASS_11V_DESIGNER_RESPONSIVE_LAYOUT_DIAGNOSIS.md` | historical | test | move only with test/reference updates |
| `PASS_11Y_SUPABASE_JWT_VALIDATION_AND_INVITE_GATE.md` | architecture/security | test + core | move only with test/reference updates |
| `PASS_11Z_LOCAL_SUPABASE_AUTH_SMOKE.md` | historical auth smoke | test + core + pass-only | move only with test/reference updates |
| `PASS_12A_DESIGNER_MULTI_SELECT_PLAN.md` | roadmap | test + core | move only with test/reference updates |
| `PASS_12A_SUPABASE_MAGIC_LINK_AND_CALLBACK.md` | historical auth | test + core | move only with test/reference updates |
| `PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN.md` | roadmap | test + core + pass-only | move only with test/reference updates |
| `PASS_12B_SUPABASE_AUTH_UX_SMOKE_POLISH.md` | historical auth | test + core | move only with test/reference updates |
| `PASS_12C_SUPABASE_INVITE_ALLOWLIST_DB_CHECK.md` | historical auth | test + core | move only with test/reference updates |
| `PASS_12D_SUPABASE_INVITE_LIVE_SMOKE.md` | historical auth smoke | core | move only with reference updates |
| `PASS_12E_RENDER_INVITE_GATE_DEPLOYMENT_PREP.md` | historical deployment | core | move only with reference updates |
| `PASS_12F_RENDER_INVITE_GATE_LIVE_SMOKE.md` | historical hosted smoke | core | move only with reference updates |
| `PASS_12G_INVITE_REQUEST_FLOW_PLAN.md` | historical planning | core | move only with reference updates |
| `PASS_12H_AUTH_GATE_REQUEST_ACCESS.md` | historical auth | test + core | move only with test/reference updates |
| `PASS_13B_OBS_SAFE_OUTPUT_ACCESS.md` | architecture/security | test + core | move only with test/reference updates |
| `PASS_13D_AUTH_GATE_PRODUCT_FRAMING_POLISH.md` | historical auth UX | test + core | move only with test/reference updates |
| `PASS_13E_INVITE_FUNNEL_ADMIN_DASHBOARD.md` | historical admin | test + core | move only with test/reference updates |
| `PASS_13G_TRUSTED_PREVIEW_SURFACE_REPAIRS.md` | historical UX | unreferenced | safe to move now |
| `PASS_13H_DESIGNER_SAFETY_PACK.md` | historical UX | test | move only with test/reference updates |
| `PASS_13I_STATUS_COLORS_AND_SHAPE_CLARITY.md` | historical UX | test | move only with test/reference updates |
| `PASS_14A_PROJECT_PERSISTENCE_ARCHITECTURE_PLAN.md` | current architecture | test + core | move only with test/reference updates |
| `PASS_14B_PROJECT_SCHEMA_API_RLS_FOUNDATION.md` | current beta/architecture | unreferenced | do not move / uncertain |
| `PASS_14C_SIGNED_IN_HOME_PROJECT_LIST_WIRING.md` | current beta history | test | move only with test/reference updates |
| `PASS_14D_EXPLICIT_SAVE_DIRTY_STATE_AND_TOPBAR_CLEANUP.md` | current beta history | test | move only with test/reference updates |
| `PASS_14E_HOSTED_PERSISTENCE_ENABLEMENT_PLAN.md` | current beta history | test | move only with test/reference updates |
| `PASS_14F_HOSTED_PERSISTENCE_ENABLEMENT_SMOKE.md` | current beta history | test | move only with test/reference updates |
| `PASS_14F_D_SURFACE_FLASH_INVESTIGATION_PLAN.md` | current beta history | unreferenced | do not move / uncertain |
| `PASS_14F_E_PERSISTED_SURFACE_LOADING_AND_SWITCH_CLEANUP.md` | current beta history | pass-only | move only with reference updates |
| `PASS_14F_F_BLOCK_STALE_SESSION_FIRST_RENDER_FLASH.md` | current beta history | pass-only | move only with reference updates |
| `PASS_14F_G_HOME_LAYOUT_AND_OPERATOR_RUNTIME_FLASH.md` | current beta history | pass-only | move only with reference updates |
| `PASS_14F_I_PERSISTED_AUTHORING_SOURCE_OF_TRUTH_BOUNDARY.md` | current architecture | pass-only | move only with reference updates |
| `PASS_14F_J_BLOCK_LOCAL_CACHED_AUTHORING_FIRST_PAINT.md` | current beta history | unreferenced | do not move / uncertain |
| `PASS_14G_REQUEST_ACCESS_RESEND_NOTIFICATION.md` | current beta history | test | move only with test/reference updates |
| `PASS_14H_INVITE_SIGN_IN_COPY_CLARITY.md` | current beta history | test | move only with test/reference updates |
| `PASS_14_PROJECT_PERSISTENCE_CLOSEOUT.md` | current beta closeout | unreferenced | do not move / uncertain |

## Safe Move Candidates

These have no inbound references in tests, root docs, or pass docs. They are good Phase B candidates for `docs/pass-history/` after a docs index exists:

- `PASS_5J_DEKO_FAST_ACTION_WORKFLOW_NOTES.md`
- `PASS_5K_OPERATOR_RUNDOWN_MODEL_PLAN.md`
- `PASS_6A_SURFACE_SEPARATION_UI_INVENTORY.md`
- `PASS_6B_DESIGNER_VISUAL_BROWSER_PLAN.md`
- `PASS_6C_OPERATOR_RUNDOWN_BROWSER_PLAN.md`
- `PASS_6D_LAYOUT_SEPARATION_PLAN.md`
- `PASS_6L_DESIGNER_STYLE_PRESETS_PLAN.md`
- `PASS_6Q_DIRECT_CANVAS_TEXT_EDITING_PLAN.md`
- `PASS_6U_DESIGNER_CONTEXTUAL_TOP_TOOLBAR_PLAN.md`
- `PASS_8A_OPERATOR_SEQUENCE_RUNDOWN_LAYOUT_PLAN.md`
- `PASS_8O_OPERATOR_CHECKPOINT.md`
- `PASS_8P_DESIGNER_CHECKPOINT.md`
- `PASS_9A_DESIGNER_TRANSFORM_HANDLES_PLAN.md`
- `PASS_9E_DESIGNER_SKEW_TILT_PLAN.md`
- `PASS_9I3_DRAG_REORDER_CONSISTENCY_PLAN.md`
- `PASS_10A_PROJECT_MANAGEMENT_PERSISTENCE_IA.md`
- `PASS_10B_PROJECT_SCHEMA_BOUNDARY_PLAN.md`
- `PASS_13G_TRUSTED_PREVIEW_SURFACE_REPAIRS.md`

Potentially safe but should wait until after early beta because they are current-context docs despite low inbound references:

- `PASS_14B_PROJECT_SCHEMA_API_RLS_FOUNDATION.md`
- `PASS_14F_D_SURFACE_FLASH_INVESTIGATION_PLAN.md`
- `PASS_14F_J_BLOCK_LOCAL_CACHED_AUTHORING_FIRST_PAINT.md`
- `PASS_14_PROJECT_PERSISTENCE_CLOSEOUT.md`

## Risky Move Candidates

Move only with test and reference updates:

- All docs read directly by `tests/reducers.test.js` or `tests/supabase-config.test.js`.
- Any doc linked from `README.md`, `KNOWN_RISKS.md`, `PRODUCT_DIRECTION.md`, `SMOKE_TESTS.md`, `WORKFLOW.md`, or `RELEASE_CHECKLIST.md`.

High-risk examples:

- `PASS_10K_REHEARSAL_CHECKLIST_AND_BETA_GAPS.md`
- `PASS_11A_LOCAL_PROJECT_SHOW_GATEWAY_PLAN.md`
- `PASS_11S_AUTH_PROVIDER_AND_PERSISTENCE_DECISION_MATRIX.md`
- `PASS_11T_MINIMAL_AUTH_AND_PROJECT_PERSISTENCE_IMPLEMENTATION_PLAN.md`
- `PASS_11Y_SUPABASE_JWT_VALIDATION_AND_INVITE_GATE.md`
- `PASS_12A_DESIGNER_MULTI_SELECT_PLAN.md`
- `PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN.md`
- `PASS_13B_OBS_SAFE_OUTPUT_ACCESS.md`
- `PASS_14A_PROJECT_PERSISTENCE_ARCHITECTURE_PLAN.md`
- `PASS_14C_SIGNED_IN_HOME_PROJECT_LIST_WIRING.md`
- `PASS_14D_EXPLICIT_SAVE_DIRTY_STATE_AND_TOPBAR_CLEANUP.md`
- `PASS_14E_HOSTED_PERSISTENCE_ENABLEMENT_PLAN.md`
- `PASS_14F_HOSTED_PERSISTENCE_ENABLEMENT_SMOKE.md`
- `PASS_14G_REQUEST_ACCESS_RESEND_NOTIFICATION.md`
- `PASS_14H_INVITE_SIGN_IN_COPY_CLARITY.md`

## Risk Analysis

### Tests That Would Break

The tests use direct root-relative reads such as:

```js
readFileSync(new URL('../PASS_14A_PROJECT_PERSISTENCE_ARCHITECTURE_PLAN.md', import.meta.url), 'utf8')
```

Moving those docs without test updates will fail `npm test`.

Tests also assert that README/SMOKE/KNOWN_RISKS mention specific filenames. Moving docs requires coordinated updates to:

- test file paths,
- expected filename/link assertions,
- root docs that link to the moved docs.

### Should Tests Be Updated Later?

Yes, but not in Phase A.

Recommended later direction:

- Add a docs index/manifest that tests read instead of hard-coding every historical pass file at root.
- Keep tests that protect active doctrine: Output safety, persistence boundaries, auth secrecy, archive safety.
- Relax tests that only prove an old pass doc exists at root.

### Long-Term Institutional Memory

Most pass docs are useful as institutional memory because they explain why the product avoided certain shortcuts:

- Output must remain Program-only.
- Designer/Operator/Output responsibilities stay separated.
- Project persistence must not store Preview/Program/Output runtime state.
- Invite/auth flows must not leak tester or invite status.
- Session routes are not durable authoring state.

The older Pass 5/6/8/9 docs are good candidates for history archive rather than deletion.

### Stale Claims That Could Confuse Future Agents

Several older auth/persistence docs say Project persistence is disabled or not implemented. That was true then, but is stale after Pass 14.

Examples likely to confuse future readers if left at root without an index:

- `PASS_11T_MINIMAL_AUTH_AND_PROJECT_PERSISTENCE_IMPLEMENTATION_PLAN.md`
- `PASS_12A_SUPABASE_MAGIC_LINK_AND_CALLBACK.md`
- `PASS_12B_SUPABASE_AUTH_UX_SMOKE_POLISH.md`
- `PASS_12C_SUPABASE_INVITE_ALLOWLIST_DB_CHECK.md`
- `PASS_12D_SUPABASE_INVITE_LIVE_SMOKE.md`
- `PASS_12E_RENDER_INVITE_GATE_DEPLOYMENT_PREP.md`
- `PASS_12F_RENDER_INVITE_GATE_LIVE_SMOKE.md`
- `PASS_12H_AUTH_GATE_REQUEST_ACCESS.md`
- `PASS_13B_OBS_SAFE_OUTPUT_ACCESS.md`
- `PASS_13D_AUTH_GATE_PRODUCT_FRAMING_POLISH.md`
- `PASS_13E_INVITE_FUNNEL_ADMIN_DASHBOARD.md`

Do not delete them. Move them behind a `docs/pass-history/` index that labels them historical and superseded where appropriate.

## Recommended Phased Cleanup Plan

### Phase A - Add Docs Index, Leave Files In Place

Create a root `DOCS_INDEX.md` or `docs/README.md` that explains:

- what to read now,
- what is historical,
- where Pass 14 current beta docs live,
- which docs are superseded.

No moves in this phase.

### Phase B - Move Unreferenced Historical Docs Only

Move the safe candidates listed above into:

```text
docs/pass-history/pass-05/
docs/pass-history/pass-06/
docs/pass-history/pass-08/
docs/pass-history/pass-09/
docs/pass-history/pass-10/
docs/pass-history/pass-13/
```

Run:

- `npm test`
- `git diff --check`
- `git status --short archive/sports-timer-prototype`

### Phase C - Move Referenced Pass Docs With Test/Reference Updates

For docs referenced by tests or root docs:

1. Move a small batch.
2. Update tests to read the new paths.
3. Update README/SMOKE/KNOWN_RISKS/PRODUCT_DIRECTION links.
4. Run full checks.

Start with historical docs whose content is clearly superseded.

Do not move Pass 14 current beta docs until early beta feedback has started or a docs index is in place.

### Phase D - Prune Or Summarize Only After Beta Feedback

After beta feedback:

- Summarize old pass docs into fewer architecture/decision records.
- Preserve docs that explain current safety doctrine.
- Delete only when a doc is clearly duplicated and no longer useful.

## Recommendation

Do not start by moving everything.

Start with Phase A. Add a docs index and leave file paths stable. Then run Phase B on the unreferenced historical pass docs. Treat all test-referenced and README-linked docs as Phase C work.
