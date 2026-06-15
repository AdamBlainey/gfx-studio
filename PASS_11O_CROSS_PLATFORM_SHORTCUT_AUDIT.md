# Pass 11O - Cross-Platform Shortcut Audit

## Summary

Public staging smoke passed for Home, Designer, Operator, and Output. This pass audits current keyboard shortcut mapping for macOS and Windows before broader trusted preview.

The current shortcut model is intentionally simple. Operator number shortcuts are row-index shortcuts only. Future assigned Fast Access Keys, Companion, Stream Deck, and hardware control remain deferred to `PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN.md`.

## Current Shortcut Model

### Designer

- `Cmd+C` / `Ctrl+C` copies the selected layer.
- `Cmd+V` / `Ctrl+V` pastes the copied layer into the active Designer graphic.
- Pasted layers receive a new id, preserve editable properties, and appear offset from the source layer.
- `Delete` / `Backspace` deletes the selected layer when focus is safe and the user is not editing text.
- `Escape` exits direct canvas text editing when that editing mode owns the interaction.
- Designer shortcuts are suppressed in `input`, `textarea`, `select`, and `contenteditable` contexts.
- Designer shortcuts are suppressed while direct canvas text editing is active.

### Operator

- `1-9` selects visible Sequence rows by row index.
- `Arrow Up` / `Arrow Down` moves Sequence selection.
- `L` loads the selected row to Preview.
- `N` triggers Next to Preview.
- `Enter` triggers Take to Program.
- `S` swaps Preview and Program.
- `Esc` clears Preview.
- `Shift+Delete` / `Shift+Backspace` clears Program.
- `Shift+Esc` clears both Preview and Program.
- Operator shortcuts are suppressed in form inputs, text areas, selects, and contenteditable contexts.

## Mac / Windows Mapping

- macOS copy/paste uses `Meta` / Command.
- Windows and Linux copy/paste use `Ctrl`.
- The current Designer implementation treats `Meta` or `Ctrl` as the command key for copy/paste.
- `Delete` and `Backspace` vary by keyboard and platform, so both are handled where relevant.
- Operator row selection supports numeric `event.key` values and `event.code` values such as `Digit1` through `Digit9`.
- Windows manual smoke is pending because Adam does not currently have Windows available.

## Code / UI Label Audit

Reviewed implementation points:

- `isKeyboardShortcutSuppressed`
- `handleDesignerKeyboardShortcut`
- `handleOperatorKeyboardShortcut`
- `renderOperatorShortcutHelpMarkup`

The Operator shortcut help should match the implemented behavior:

- `1-9` = Select sequence row
- `Arrow Up / Down` = Move selection
- `L` = Load selected row to Preview
- `N` = Next to Preview
- `Enter` = Take to Program
- `S` = Swap Preview/Program
- `Esc` = Clear Preview
- `Shift+Delete / Shift+Backspace` = Clear Program
- `Shift+Esc` = Clear Both

The help card should not imply assigned Fast Access Keys, direct-to-Program shortcuts, login/account behavior, hardware control, or Companion/Stream Deck integration.

## Known Limitations

- Current `1-9` shortcuts are row-index based and temporary.
- Row-index shortcuts depend on visible Sequence order.
- They do not scale to long shows, filtered views, assigned graphics, or Deko-style Fast Access Key muscle memory.
- FAK assignment is deferred to `PASS_12B_OPERATOR_FAST_ACCESS_KEYS_PLAN.md`.
- Browser and OS focus rules can vary, especially around reserved shortcuts and active form fields.
- Windows behavior is logic-audited by tests, but Windows manual smoke remains pending.
- No direct-to-Program shortcuts should be added beyond existing Take, Swap, Clear Program, and Clear Both operations.

## Acceptance Direction

- Code, UI labels, and `SMOKE_TESTS.md` should match.
- Tests should cover platform-neutral shortcut logic where possible.
- macOS Command copy/paste and Windows/Linux Control copy/paste should both be covered.
- Shortcut suppression should protect text inputs, selects, textareas, contenteditable elements, and direct canvas text editing.
- Operator shortcut behavior should remain Preview/Program safe.
- Output should remain Program-only.
- Windows remains logic-audited unless manually tested later.

## Manual Smoke Checklist

macOS:

- `Cmd+C` copies a selected Designer layer.
- `Cmd+V` pastes a selected copied layer with offset.
- `Delete` / `Backspace` delete a selected layer only when not editing text.
- Designer shortcuts do not fire while typing in inputs or direct text editing.
- Operator `1-9`, arrows, `L`, `N`, `Enter`, `S`, `Esc`, `Shift+Esc`, `Shift+Delete`, and `Shift+Backspace` match the help card.

Windows:

- `Ctrl+C` copies a selected Designer layer.
- `Ctrl+V` pastes a selected copied layer with offset.
- `Delete` / `Backspace` delete a selected layer only when not editing text.
- Operator shortcuts match the help card.
- Manual smoke pending.

## What Not To Implement

Do not implement in this pass:

- Fast Access Key assignment
- hardware controller integration
- Companion or Stream Deck integration
- user-configurable shortcuts
- direct-to-Program shortcuts
- auth/login/accounts
- persistence
- telemetry implementation
- OGraf
- AI
- social comments
- NDI
- WebM/video support
- multi-output routing

## Final Recommendation

Keep the current shortcut model simple for Sprint 1 trusted preview. Tighten labels, tests, and smoke docs so macOS and Windows behavior is clear. Treat assigned FAKs, hardware control, and scalable operator shortcut models as roadmap work, not a stabilization patch.
