# RELEASE_CHECKLIST.md

## Pre-Release Checklist

- [ ] `npm test` passes
- [ ] `git diff --check` passes
- [ ] `git status --short archive/sports-timer-prototype` shows no unintended archive changes
- [ ] Designer surface loads
- [ ] Operator surface loads
- [ ] Output surface loads
- [ ] No obvious console errors
- [ ] Existing archived prototype remains preserved
- [ ] Documentation reflects current direction
- [ ] Smoke tests completed
- [ ] Known risks updated
- [ ] No persistence/backend/auth/billing changes are included unless explicitly scoped

## Output Surface Checklist

- [ ] Output route has no editor/operator UI chrome
- [ ] Output renders Program state only
- [ ] Transparent background behavior is preserved where applicable
- [ ] Browser-source use case remains protected
- [ ] Designer edits do not change Output
- [ ] Operator Preview changes do not change Output
- [ ] Take / Swap update Output only because Program changes
- [ ] Clear Program / Clear Both blank Output

## Designer Checklist

- [ ] Brand card works
- [ ] Graphics browser works
- [ ] Elements section works
- [ ] Text/Image/Rectangle/Strip/Pill/Badge/Star tools work
- [ ] Fill/opacity/stroke and text stroke controls work
- [ ] Rotation works
- [ ] Shape Skew X works
- [ ] Image Bin reuse works
- [ ] Copy/paste with offset works
- [ ] Direct canvas text editing works
- [ ] Layer drag reorder and row trash work
- [ ] Designer edits remain isolated from Operator Preview, Program, and Output

## Operator Checklist

- [ ] Preview / Program monitors render
- [ ] Live Controls work: Next, Take, Swap, Clear Preview, Clear Program, Clear Both
- [ ] Sequence rows render thumbnails; the separate Add Graphic section remains absent
- [ ] Row select, Row Load, row delete, and Sequence drag reorder work
- [ ] Preview / Program badges are accurate
- [ ] Shortcuts card matches implemented shortcuts
- [ ] Output remains Program-only

## Rehearsal Checklist Before Online MVP

- [ ] Run `PASS_10K_REHEARSAL_CHECKLIST_AND_BETA_GAPS.md`
- [ ] Create graphics in Designer
- [ ] Build a Sequence in Operator
- [ ] Operate Preview / Program with live controls and keyboard shortcuts
- [ ] Verify Output in Program-only mode
- [ ] Capture findings before 11B Local Project/Show Gateway UI prototype

## Documentation Checklist

- [ ] AGENTS.md is current
- [ ] PRODUCT_DIRECTION.md is current
- [ ] KNOWN_RISKS.md is current
- [ ] WORKFLOW.md is current
- [ ] SMOKE_TESTS.md is current
- [ ] ARCHIVE_NOTES.md is current if archive was intentionally touched
