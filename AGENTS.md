# GFX Studio Agent Guide

## Product Direction

GFX Studio is currently a sports-first MVP.

The near-term goal is to finish and polish a strong sports graphics workflow built around:
- editor
- scorekeeper
- display

The long-term direction is broader: GFX Studio should evolve into a flexible live graphics studio for broadcasters and streamers, not a permanently sports-only tool.

Future widget categories may include:
- weather
- markets
- charts
- polls
- chat overlays
- tickers
- other live graphics modules

Do not implement future categories unless the user explicitly asks for them.

Sports is the current wedge, not the final product boundary.

## Current Priorities

Prioritize:
- finishing the sports MVP
- improving usability
- improving reliability
- preserving transparent encoder/browser-source output
- keeping the tri-view workflow solid

Deprioritize unless explicitly requested:
- speculative expansion into non-sports verticals
- premature abstraction for hypothetical future widget types
- marketing-site or business-system work not tied to the MVP

## Architecture Guardrails

Preserve the tri-view model:
- `editor`
- `scorekeeper`
- `display`

Preserve transparent, encoder-friendly display behavior.

Keep the architecture modular and widget-based.

When naming modules, state, or concepts:
- prefer generic names where practical
- avoid hard-coding sports assumptions into foundational architecture
- allow sports-specific behavior to live in presets, widgets, or feature modules rather than becoming the only mental model of the app

Good direction:
- generic session model
- generic widget renderer
- preset-driven behavior
- view-specific controllers

Avoid:
- coupling core renderer or session plumbing only to sports terminology when a generic name would work
- introducing future-facing categories unless explicitly requested
- large speculative refactors without immediate product value

## Change Strategy

Prefer practical, incremental changes over speculative expansion.

When making changes:
- keep diffs focused
- preserve working behavior in editor, scorekeeper, and display
- prefer extending existing modules over large rewrites
- only generalize where it clearly helps the current MVP and future widget-based growth

If a change could pull the codebase toward a sports-only dead end, choose the more generic structure as long as it does not overcomplicate the MVP.

## Local Project Notes

- Start the app with `npm start`.
- The Node server in [`server.js`](/Users/adamdblainey/GFX Studio/server.js) serves both the static app and the shared session transport.
- Default local URL is `http://localhost:8000`.
- Session sync currently depends on same-origin REST + SSE, so avoid splitting frontend and backend origins unless explicitly requested.
- Display output must remain suitable for browser-source/encoder workflows such as Wirecast.
- When changing display behavior, verify transparency and positioning assumptions carefully.
- When changing session behavior, verify sync across separate contexts, not just within one browser tab set.
- Prefer preserving lightweight deployment assumptions: single Node app, simple static serving, practical MVP infrastructure.

## Verification Expectations

For relevant changes, prefer retesting:
- editor view
- scorekeeper view
- display view
- same-session sync behavior
- transparent display behavior when display-related code changes

When in doubt, protect the sports MVP, the tri-view model, and transparent display output first.

# GFX Studio — AGENTS.md

## Product direction

GFX Studio is a browser-based live graphics studio for broadcasters and streamers.

Current priority is a **sports-first MVP**, but the long-term product direction is broader:
- live sports graphics
- weather graphics
- market / finance graphics
- charts
- polls
- chat overlays
- tickers
- election graphics
- other modular live broadcast widgets

Sports is the wedge, not the limit.

When making implementation decisions, preserve a path toward a broader widget-based live graphics platform.

---

## Current MVP priorities

Focus on completing and polishing the current sports MVP.

Current core views:
- **Editor** — full design and layout control
- **Scorekeeper** — safe operational control for game data only
- **Display** — transparent encoder/browser-source-ready overlay output

Current MVP goals:
- reliable real-time sync between Editor, Scorekeeper, and Display
- transparent Display output for OBS, Wirecast, vMix, and similar tools
- usable sports scorebug / scoreboard workflow
- strong operator usability
- clean, modern, professional UI
- practical local and later hosted deployment

Do **not** broaden the implementation into future categories unless explicitly asked.

---

## Architectural principles

### 1. Keep the widget system generic
Widgets should be modeled as reusable live graphics elements, not just sports-only blocks.

Prefer generic concepts like:
- `widget`
- `session`
- `renderer`
- `layout`
- `dataSource`
- `displayRoot`
- `view`

Avoid hard-coding sports assumptions into shared renderer or app shell logic.

Sports-specific behavior should live in sports/game logic, not in the generalized rendering system.

### 2. Preserve the tri-view model
The app currently relies on:
- Editor
- Scorekeeper
- Display

Do not collapse or blur these responsibilities without an explicit request.

Responsibilities:
- **Editor** writes game state and layout state
- **Scorekeeper** writes safe game state only
- **Display** reads and renders only

### 3. Keep Display encoder-safe
Display is a first-class output surface.

Rules:
- transparent output is critical
- avoid introducing UI chrome into Display
- avoid background fills in Display unless explicitly intended
- preserve predictable, stable rendering for browser-source workflows
- changes that affect Display should be tested with encoder/browser-source use in mind

### 4. Prefer modularity over sports lock-in
When naming files, functions, state, and components, choose names that will still make sense if future widgets include:
- weather
- markets
- charts
- polls
- chat overlays
- tickers

Do not prematurely implement these future categories, but avoid boxing the codebase into “scoreboard only.”

### 5. Incremental change over speculative expansion
Prefer practical, shippable improvements to the current MVP over broad speculative architecture.

Good:
- tightening existing UX
- improving sync reliability
- improving display fidelity
- simplifying operator workflows
- making styling more flexible

Avoid:
- adding major new feature families without a clear request
- speculative abstractions with no immediate use
- large rewrites when smaller refactors can preserve momentum

---

## UX and product guidelines

### Editor
Editor should feel like a modern, approachable live graphics builder:
- clean
- modular
- production-friendly
- not cluttered
- not excessively technical

The 1920x1080 broadcast canvas should feel like the primary composition surface.

### Scorekeeper
Scorekeeper should be:
- safe
- simplified
- fast
- operator-friendly
- resistant to accidental design/layout edits

Only expose controls necessary for safe live operation.

### Display
Display should be:
- transparent
- clean
- render-only
- suitable for browser source use in encoders

Do not add unnecessary overlays, labels, or framing to Display unless explicitly requested for debugging.

---

## Font and design guidance

For MVP, use **web-font-first** choices only.

Current lean MVP font direction:
- UI: `Inter`
- Baseball/classic: `Georgia`
- Basketball: `Bebas Neue`
- Football/Hockey: `Rajdhani`
- Generic/neutral: `Inter Tight`

Do not introduce licensed/commercial fonts unless explicitly requested.

Recommended fonts should be curated, not dumped into large raw lists.

---

## Styling guidance

Prefer:
- dark, modern UI shell
- crisp broadcast canvas treatment
- restrained visual hierarchy
- practical operator usability
- clear selected state
- predictable layout

Avoid:
- noisy backgrounds
- excessive decorative chrome
- “gamer overlay” aesthetics
- generic admin-dashboard clutter

---

## State and sync guidance

Current direction supports shared session state across views.

Preserve and respect:
- session-based URLs
- real-time update behavior
- separation of game state and layout state
- practical transport choices that support encoder/browser-source workflows

When changing session behavior:
- avoid breaking existing tri-view sync
- prefer backward-compatible state evolution when practical
- preserve a clean path from local MVP toward hosted deployment

---

## Deployment and infrastructure guidance

The project is currently MVP-first and may run locally or on a simple hosted Node environment.

Keep the code deployable as a straightforward web app:
- static frontend + Node backend
- session-based API
- live update transport suitable for broadcast workflows

Do not prematurely optimize for scale.
Do not assume full SaaS infrastructure unless explicitly asked.

---

## When making changes

When working on a task:
1. Preserve current MVP functionality unless the task explicitly changes it
2. Avoid unnecessary architecture churn
3. Keep modifications scoped to the requested goal
4. Summarize:
   - what changed
   - what files changed
   - how to retest
   - any caveats

If a requested change risks breaking core MVP behavior, say so clearly and propose the smallest safe path.

---

## What not to do unless explicitly requested

Do not proactively add:
- template gallery implementation
- billing/paywall
- auth/accounts
- external data feeds
- hotkeys / Stream Deck
- logo upload
- shape libraries
- chat/poll/chart widgets
- weather/market/election modules
- public marketing site features

These are likely future directions, but not current default implementation work.

---

## Preferred mindset

Build GFX Studio as:
- a sports-first MVP now
- a modular live graphics platform later

Protect the momentum of the current MVP while keeping the architecture open enough for future expansion.
