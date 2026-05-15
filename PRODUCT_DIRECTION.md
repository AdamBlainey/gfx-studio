# PRODUCT_DIRECTION.md

## GFX Studio Product Direction

GFX Studio is a modern browser-based broadcast graphics studio.

It combines ideas from:

- Canva-style visual design
- NewBlue Titler-style live graphics
- Pinnacle/Avid Deko-style live operation

## What GFX Studio Is Not

GFX Studio is not primarily a sports timer app.

The earlier sports timer work remains valuable, but it is not the current MVP direction.

Timers, clocks, scorebugs, and widgets should return later as modules inside the larger graphics system.

## Primary Product Surfaces

### 1. Designer / Editor

The Designer is the first priority.

It should allow users to create broadcast graphics such as:

- Lower thirds
- Bugs
- Scorebug-style layouts
- Full-screen graphics
- Sponsor graphics
- Matchup cards
- Player cards
- Promos
- Tickers
- Templates

Initial Designer features may include:

- 16:9 canvas
- Text layers
- Shape layers
- Image layers
- Layer positioning
- Style controls
- Save/load graphics
- Template structure

### 2. Operator / Live Control

The Operator surface is inspired by Deko-style live operation.

It should eventually support:

- Preview / Program workflow
- Graphic bins
- Read Preview
- Read Program
- Take
- Clear
- Sequences
- Macros
- Keyboard shortcuts
- Fast Action Keyboard-style operation
- Live text/template field replacement

This surface should feel like a live graphics instrument.

### 3. Clean Output / Renderer

The Output surface is the encoder-facing browser output.

For MVP, it should render Program state only.

It should be suitable for:

- OBS browser source
- Wirecast browser source
- vMix browser source
- Hardware/software encoder workflows

It should avoid UI chrome and preserve clean broadcast output.

## Product Inspiration

### NewBlue Titler

Useful reference for live graphics creation and operation.

### Avid/Pinnacle Deko

Useful reference for broadcast character generator concepts, especially:

- Preview/Program
- Fast operation
- Dedicated keyboard workflows
- Sequences
- Macros
- Effects
- Motions
- Graphic bins

### Canva

Useful reference for approachable graphic design UX.

## MVP Direction

The MVP should establish:

1. Designer route/surface
2. Operator route/surface
3. Output route/surface
4. Basic graphic object model
5. Program rendering
6. Save/load workflow

Current doctrine:

- Designer edits saved design graphics.
- Operator loads saved graphics into Preview as snapshots/instances.
- Take freezes Operator Preview into Program.
- Output renders Program only.

The saved graphics and project/show planning bridge is captured in `PASS_5A_PROJECT_GRAPHICS_PLAN.md`.

Future architecture should allow Designer, Operator, and Output to become separate clients coordinated by server-owned project/show state.

Do not make timers the MVP center.
