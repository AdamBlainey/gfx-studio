# WORKFLOW.md

## Standard Workflow

1. Inspect current repo state with `git status -sb` and recent `git log`.
2. Read `AGENTS.md`, `PRODUCT_DIRECTION.md`, `KNOWN_RISKS.md`, and any current pass/checkpoint docs relevant to the task.
3. Confirm which surface is affected:
   - Designer / Editor
   - Operator / Live Control
   - Clean Output / Renderer
   - Shared model/view helpers
4. Make the smallest safe change.
5. Preserve the three-surface architecture.
6. Preserve `archive/sports-timer-prototype/`.
7. Avoid unnecessary refactors.
8. Test the affected area.
9. Document proof of what changed.
10. Commit with a clear message when the task asks for a commit.

## Standard Verification

Run these before reporting done unless the user explicitly scopes a smaller check:

```bash
npm test
git diff --check
git status --short archive/sports-timer-prototype
```

Also run relevant headless/manual smoke for the changed surface:

- Designer smoke for Designer UI/model changes.
- Operator smoke for live-control or Sequence changes.
- Output smoke for renderer changes.
- Full rehearsal smoke before project/persistence planning.

Report:

- Commit hash and message.
- Files intentionally touched.
- Test result.
- Diff-check result.
- Archive untouched result.
- Smoke proof.
- Risks and behavior intentionally not implemented.

## Trusted Preview Sprint Practice

After staging deploy, organize work into scoped two-week sprints. Select sprint issues from tested public-preview feedback, trusted tester notes, and current roadmap docs.

Do not pull broad roadmap features into implementation just because they are exciting. Capture them, triage them into sprint now / roadmap later / parked, and protect staging reliability, Output safety, and the session-local data boundary first.

Trusted-preview feedback should be captured manually until telemetry is deliberately scoped. Absence of telemetry is not a blocker for the first trusted preview; do not add analytics as a side effect of unrelated work.

## Bug Report Intake

When handling a bug report, capture:

- What the user expected
- What actually happened
- Steps to reproduce
- Browser/OS if relevant
- Surface affected:
  - Designer
  - Operator
  - Output
  - Shared state/sync

## Branching

Use short descriptive branch names, for example:

```txt
docs/direction-reset
feature/designer-skeleton
fix/output-render-state
```

## When To Stop And Ask Adam

Stop and ask before:

- Deleting archived prototype work
- Replacing the app framework
- Changing the three-surface paradigm
- Adding timers/widgets as the main MVP
- Starting persistence or project management implementation
- Introducing a backend
- Adding authentication
- Adding referral or invite-reward loops
- Adding billing
- Adding direct-to-Program behavior
- Making broad architectural changes

Auth planning may happen in docs, and narrow auth spikes may happen only when explicitly scoped. Before committing auth or persistence work, verify that no real secrets are printed, logged, committed, screenshotted, or exposed to browser JavaScript.

Auth route work must validate identity server-side and must not trust client-supplied ownership fields such as `owner_user_id`. Keep Project persistence disabled unless real auth validation, invite behavior, and RLS smoke are explicitly in scope.
