# Pass 15 - Canonical Deployment Closeout

## Final Checkpoint

- Pass 15 closes at implementation checkpoint `2591d0b Merge Pass 15A.1 UI initialization hotfix`.
- Canonical beta application: `https://gfxstudio.mixup.live`.
- Render continues to deploy from `main`.
- Pass 15 consisted of Pass 15A canonical-domain readiness and the Pass 15A.1 verification hotfix. No Pass 15B was started.

## Scope Delivered

Pass 15 established the canonical beta domain while preserving the existing security, persistence, and live-output boundaries.

Delivered:

- Origin-aware application links and trusted redirect handling for the canonical beta domain.
- Canonical magic-link return to `gfxstudio.mixup.live`.
- Canonical browser-source Output with the existing `view=output` and session identity.
- Continued direct Render-host access for deployment verification and rollback.
- Local development remains on the active local origin.
- Program Output remains unauthenticated, chromeless, and Program-only.
- Gateway persisted loading now uses one account-neutral `aria-busy` region instead of project-shaped placeholders.
- Saved-Project hydration owns navigation into Designer and Operator, preventing fragmented stage-only or monitor-only first paint.
- Operator Add Graphic was intentionally removed without adding a replacement workflow.
- Operator Sequence remains visible and functional, including when empty.

## Commits

- `e1681e6 Merge Pass 15A canonical domain readiness`
- `3b345f3 Fix persisted surface initialization`
- `2591d0b Merge Pass 15A.1 UI initialization hotfix`

The principal Pass 15A feature commit was `0fc305c Prepare canonical GFX Studio beta domain`.

## Verification Evidence

Final implementation verification:

- `npm test`: 493/493 passing.
- `git diff --check`: clean.
- Working tree: clean.
- `archive/sports-timer-prototype`: clean.
- Local `main` and `origin/main`: `2591d0b` before this documentation closeout.

Deployed verification:

- Canonical health returned `{"ok":true}`.
- Public auth configuration reported configured auth, required auth, required beta invite gating, staging environment, and `https://gfxstudio.mixup.live` as the public app base URL.
- Magic-link return remained on `gfxstudio.mixup.live`.
- Authenticated Gateway loading was neutral and exposed no project names or authored content before hydration.
- Saved Shows opened into complete Designer and Operator surfaces without fragmented intermediate paint.
- Operator Sequence was present and functional; Add Graphic was absent.
- Browser Output remained chromeless and unauthenticated.
- OBS Browser Source and Wirecast browser/web source checks passed on canonical Output.
- No blank screen, authentication loop, fragmented authoring first paint, or fallback to the Render hostname was observed in the tested canonical workflow.

## Intentional Retained State

- `PUBLIC_APP_ENV=staging` remains intentional for the private beta.
- Cloudflare remains DNS-only.
- Render continues to deploy from `main`.
- Authentication remains required for Home, Designer, and Operator.
- Beta invite gating remains enabled.
- Program Output remains unauthenticated, chromeless, and Program-only.
- `/api/projects` remains the account-owned authoring source of truth.
- `/api/sessions` remains runtime/live transport only.
- Cached-first-paint protection remains required; persisted authoring must not paint before owned Project hydration.
- Direct Render-host compatibility remains available for deployment verification and rollback.
- The repository has no production build script; none was added.

## Verification Findings Resolved

- The former Gateway loading cards were generic static placeholders. They were misleading UI, not evidence of cross-account data exposure.
- Designer and Operator fragmented paint came from generic navigation routing before asynchronous saved-Project hydration completed. Saved-project event ownership now prevents that premature mount.
- Pass 15A did not restore Operator Add Graphic. Its removal in Pass 15A.1 was an intentional product correction.
- Send to Show remains deferred and was not implemented.

## Deferred Decision Sequence

The approved next decision sequence is:

1. Run a deployed beta persistence rehearsal.
2. Perform an evidence-based beta-readiness audit.
3. Classify findings as Beta blocker, High-friction gap, Polish, or Deferred.
4. Select the next bounded pass from that evidence.

These activities were not performed as part of this closeout. This document does not define a new implementation pass.

## Closeout

Pass 15 is complete at `2591d0b`, with this documentation-only closeout layered afterward. No application behavior, infrastructure, authentication, persistence, ownership, Output access, environment variable, DNS record, or production data changed during closeout.
