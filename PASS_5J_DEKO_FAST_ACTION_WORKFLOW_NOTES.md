# Pass 5J - Deko FastAction Workflow Notes

Source: Avid Deko Products User's Guide v5.3.1, focused on pages 45-47, 53-54, and 773-782.

## 1. Summary

Deko's FastAction Keyboard was not just a row-hotkey system. It combined a hardware numeric entry buffer, a visible graphics counter, explicit read commands, Preview/Program channel targeting, sequence playback controls, and dedicated clear keys for fast live operation.

The most important lesson for GFX Studio is to keep the current Safe Mode intact:

- `1-9` selects an Operator row.
- `L` loads the selected row to Preview.
- `Enter` takes Preview to Program.
- Output renders Program only.

The next step should not be `Shift+1-9` or any direct-to-air shortcut. Deko's model suggests a stronger intermediate design: numeric recall plus explicit `Read Preview`, `Read Program`, and `Read Next` equivalents. Direct Program actions can come later, behind clear mode and safety boundaries.

## 2. Deko FastAction Concepts

The Deko manual describes three related concepts that matter to GFX Studio:

- Enhanced keypad: even without the optional FastAction Keyboard, Deko could use the numeric keypad to enter numerical file names and read them quickly.
- FastAction Keyboard: a dedicated keyboard for real-time on-air environments, with single-keystroke access to common operations, an alphanumeric display, a numeric keypad, and dedicated Deko function keys.
- FastAction workflow: operators type or step through a file number, then explicitly read that target into the selected window, Preview, or Program.

Important concepts from the FastAction pages:

- Graphics counter: an alphanumeric display showing the numeric file location or filename being entered. After a read, it advances toward the next sequential file.
- Numeric keypad: enters numeric filenames/locations for fast recall.
- `Read`: opens the file shown in the counter into the currently selected window.
- `Read Preview`: opens the counter target into Preview without requiring the Preview window to be focused.
- `Read Program`: opens the counter target into Program without requiring the Program window to be focused.
- `Prev` / `Next`: cycles through files in the current directory and updates the counter target.
- `Read Next`: supports sequential operation by advancing through files and moving graphics through Preview/Program quickly.
- `Clear Preview` / `Clear Program`: dedicated channel clear actions.

This is a command system built around a buffered target and an explicit destination, not a simple one-key row launch surface.

## 3. Random Graphics Workflow

Deko's random graphics workflow is file-number driven:

1. Enable the numeric keypad.
2. Use a layout that exposes Preview and Program.
3. Clear Preview and Program if needed.
4. Clear the graphics counter if it already contains a target.
5. Type a numeric file location.
6. Press `Read Preview` or `Read Program`, or use `Next` to skip ahead.

For GFX Studio, this maps to a future operator workflow like:

- Type a number into a command buffer.
- Show that buffered target clearly.
- Press a command to load it to Preview.
- Optionally, in a separate unsafe/armed mode, press a command to load directly to Program.

Current GFX Studio row numbers are intentionally safer: `1-9` selects a row, but does not load or take. That is closer to choosing a target than executing a Deko read command.

## 4. Sequential Graphics Workflow

Deko's sequential workflow uses a starting number and repeated read-next operation:

1. Clear Preview and Program.
2. Type a starting file number.
3. Press `Read Preview`.
4. Press `Read Next` repeatedly to advance through the sequence.

The key product idea is not just "next row." It is a repeatable show-running mode where the system knows the next target, shows it to the operator, loads it into Preview, and can advance through a sequence with minimal friction.

For GFX Studio, this suggests future sequence/rundown behavior:

- An explicit ordered sequence of graphic references.
- A visible current/next pointer.
- A `Read Next` equivalent that loads the next sequence item to Preview.
- A separate `Take` command that freezes Preview into Program.
- Optional combined actions only after the safety model is proven.

## 5. Preview/Program Implications

Deko's Preview and Program model reinforces the GFX Studio three-surface contract:

- Preview is preparation.
- Program is what is on air.
- Clear Preview and Clear Program are separate.
- A command can target Preview without changing Program.
- A command can target Program directly, but that is powerful and should be treated as higher risk.

The Deko layout notes also matter. Sequence Playback and Effect Playback layouts include Preview and Program windows next to the sequence/effect control surface. That aligns with GFX Studio's Operator surface: the operator should see the bin/sequence controls and both broadcast monitors together.

GFX Studio should continue to preserve:

```txt
Designer edits saved graphics.
Operator loads saved graphics into Preview snapshots.
Take freezes Preview into Program snapshots.
Output renders Program only.
```

## 6. What GFX Studio Already Implements

GFX Studio already has the safe foundation:

- Saved graphics library.
- Operator fast-action rows.
- Visible row hotkey labels.
- `1-9` selects an Operator row only.
- Arrow keys move row selection.
- `L` loads selected row to Preview.
- Load to Preview deep-copies saved graphics into isolated Preview snapshots.
- `Enter` takes Preview to Program.
- `Escape` clears Preview.
- `Shift+Delete` / `Shift+Backspace` clears Program.
- Output follows Program only.
- Keyboard shortcuts are suppressed while typing or editing.
- Preview and Program stay isolated from later Designer edits and saved graphic CRUD.

This is a strong Safe Mode. It gives operator speed without letting a single number key change air state.

## 7. What GFX Studio Should Not Implement Yet

Do not rush into:

- `Shift+1-9` as direct load or direct take.
- Number key instant-load behavior.
- Number key instant Program behavior.
- Direct-to-air row hotkeys.
- A hidden numeric command buffer with no visible confirmation.
- Full playlist/rundown sequencing.
- Macro execution.
- Automation file reading.
- Dual Program channel behavior.

Deko operators used dedicated hardware with an alphanumeric display, mode lights, dedicated channel keys, and a trained on-air workflow. Browser-based operators do not automatically have the same tactile confidence or mode awareness.

## 8. Recommended Future Operator Modes

Recommended mode ladder:

1. Safe Mode
   - Current behavior.
   - Numbers select rows.
   - `L` loads Preview.
   - `Enter` takes Program.

2. Numeric Recall Mode
   - Add a visible command buffer.
   - Numbers enter a target number rather than immediately selecting a row.
   - `Read Preview` equivalent loads the buffered target to Preview.
   - `Esc` or `Clear` clears the buffer.

3. Sequence Mode
   - Add ordered sequence/rundown rows.
   - Add visible current/next indicators.
   - Add `Read Next` equivalent to load the next sequence item to Preview.
   - Preserve explicit `Take`.

4. FastAction Mode
   - Optional, operator-enabled mode.
   - May include direct Program actions.
   - Must include visible mode state, clear shortcut help, and maybe an arming/confirmation preference.

5. Automation/Macro Mode
   - Future-only.
   - Treat Deko macros and automation as inspiration for saved operator commands, data-driven templates, or external control.
   - Do not couple this to the current row selection shortcuts yet.

## 9. Candidate Future Shortcuts/Actions

Candidate commands to explore later:

- `Read Preview`: load buffered target or selected row to Preview.
- `Read Program`: load buffered target directly to Program, disabled by default.
- `Read Next`: load next sequence item to Preview.
- `Prev` / `Next`: move the buffered target or sequence pointer without loading.
- `Clear`: clear command buffer.
- `Clear Preview`: keep current `Escape` behavior, or add explicit UI key mapping later.
- `Clear Program`: keep `Shift+Delete` / `Shift+Backspace` until a safer hardware-like model exists.
- `Browse Graphics`: open/search graphic bin or focus row list.
- `Sequence Edit`: future shortcut to switch Operator into sequence/rundown mode.

Possible browser-safe mapping, not yet implementation:

```txt
Safe Mode:
1-9       Select row
L         Load selected row to Preview
Enter     Take Preview to Program

Future Numeric Recall Mode:
0-9       Build visible target buffer
L         Read buffered target to Preview
N         Read Next to Preview
Enter     Take Preview to Program
Esc       Clear buffer or Preview depending on focus/mode
```

## 10. Risks And Safety Considerations

Primary risks:

- Accidental Program changes from overloaded number keys.
- Confusing row selection with load/take behavior.
- Hidden mode state causing operators to think they are selecting when they are actually loading.
- Direct Program actions bypassing Preview review.
- Shortcut conflicts while typing graphic names or editing text layers.
- Browser focus differences compared with dedicated Deko hardware.
- Operators using regular keyboards without tactile separation between command groups.

Safety rules to preserve:

- Preview mutations must be explicit.
- Program mutations must be even more explicit.
- Output must remain Program-only.
- Designer selection must not load Preview.
- Saved graphic CRUD must not mutate Preview or Program.
- Shortcut suppression must remain centralized and heavily tested.
- Any future faster mode must be visibly enabled and easy to exit.

## 11. Proposed Next Implementation Pass

Recommended next pass:

```txt
Pass 5K - Operator Sequence/Rundown Planning
```

Make it planning-first or model-only. Define:

- Sequence/rundown document shape.
- Sequence item references to saved graphics.
- Current/next pointer model.
- `Read Next` semantics.
- How sequence selection differs from Designer active graphic and Operator selected row.
- How sequence load-to-Preview preserves snapshot isolation.
- How to represent "next" without changing Program.
- How Safe Mode and future FastAction Mode coexist.

Do not implement direct-to-air shortcuts yet. The better next product move is to design `Read Next` and sequence state carefully, because that matches Deko's operational model more closely than making row hotkeys more aggressive.
