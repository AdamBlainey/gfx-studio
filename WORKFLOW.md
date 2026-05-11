# WORKFLOW.md

## Standard Workflow

1. Read PRODUCT_DIRECTION.md.
2. Read KNOWN_RISKS.md.
3. Inspect current repo state.
4. Make the smallest safe change.
5. Avoid unnecessary refactors.
6. Test the affected area.
7. Document proof of what changed.
8. Commit with a clear message.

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
- Introducing a backend
- Adding authentication
- Adding billing
- Making broad architectural changes
