# Pass 14D — Explicit Save, Dirty State, And Topbar Cleanup

## Summary

Pass 14D adds an explicit `Save Show` flow for signed-in persisted Shows and cleans up the Designer/Operator topbar.

Signed-in users now open saved Shows from Home, edit durable authoring state, see a compact save status, and choose when to save the current authoring document back to `/api/projects/:projectId`.

## Save Show

- `Save Show` appears only when the current session has a persisted Project id from Home.
- Save exports the current durable Project document from the session and calls `PUT /api/projects/:projectId`.
- The request sends `{ name, project }`.
- If the Show name input contains an unsubmitted rename, Save commits that visible name into the session before building the payload.
- The server still derives ownership from the authenticated JWT and sanitizes the Project document.
- On success, status returns to `Saved`.
- On failure, status shows `Save failed` and the existing safe Project API error message is used.

The saved payload continues to exclude Preview, Program, Output, selection, undo, clipboard, auth/session, owner authority, Output tokens, and other runtime fields through the existing Project export and server sanitation boundaries.

Name source of truth:

- `projects.name` is the authoritative account-list and Home card name.
- `project_json.name` should match the saved Show name for portable export/import.
- `session.meta.projectName` is the current editable topbar Show name.
- `session.meta.persistedProjectName` records the opened account row name, but must not override an intentional local rename.
- `Save Show` persists the current visible/session Show name to both the `PUT` payload `name` and `project.name`.

## Dirty State

Dirty state is tracked by comparing a portable durable Project fingerprint against the last opened or saved Project fingerprint.

Tracked as unsaved:

- Show name changes
- Saved graphic create, rename, duplicate, delete
- Layer add, delete, reorder, text edits, and property edits
- Image asset authoring changes
- Brand typography/default changes
- Include in Show metadata toggles
- Operator Sequence add, delete, duplicate, and reorder changes

Intentionally ignored:

- Load Preview
- Take
- Swap
- Clear Preview
- Clear Program
- Clear Both
- selected Designer layer
- selected Operator row
- route changes
- menu open/close
- undo stack alone
- clipboard/copied layer state

Volatile `createdAt` and `updatedAt` fields are ignored in the dirty fingerprint so live runtime commands and repaired timestamp defaults do not make a saved Project appear dirty.

## Topbar Cleanup

Designer and Operator now keep the primary workflow visible:

- Home / Design / Operate / Output navigation
- editable Show name
- `Save Show` and compact save status
- cog icon button for secondary Show file actions
- user icon button for signed-in account controls

The Show menu contains:

- Export Show
- Import Show

The account menu contains:

- signed-in email
- Sign out

Output remains chrome-free and does not render Save, account, or Show menu controls.

## Persisted vs Local Behavior

Persisted account-backed Shows show:

- `Saved`
- `Unsaved changes`
- `Saving...`
- `Save failed`
- `Imported. Save Show to update account copy.`

Temporary local sessions show:

- `Temporary — export to keep`

Local sessions do not call the Project save API. Export remains the keep-work path.

Import from Designer/Operator replaces the current working session locally. If the current session is backed by a persisted Project, the imported content is not saved to the account row until the user clicks `Save Show`.

## Non-Goals

- No autosave.
- No realtime/team collaboration.
- No team/group workflow model.
- No per-Project Output tokens.
- No Supabase Storage/CDN.
- No change to Output Program-only behavior.
- No persistence of Preview, Program, Output, selection, undo, route, clipboard, auth/session, bearer tokens, or Output token fields.

Future team/group workflows still need a stronger split between shared Project authoring state and active live runtime/control-room state, so one designer opening Home cannot clear an operator's active Program state.

## Manual Smoke

Use local `.env` with:

```bash
PROJECT_PERSISTENCE_ENABLED=true
AUTH_REQUIRED=true
```

Checklist:

- Sign in locally.
- Home shows saved Shows.
- Open a saved Show in Designer.
- Topbar is visually cleaner than before.
- Open the account menu.
- Account menu shows the signed-in email.
- Sign out works from the account menu.
- Sign back in.
- Open the cog Show menu.
- Show menu contains Export Show and Import Show.
- Export from the menu downloads a portable `.gfxproject.json`.
- Exported JSON has no `sourceSessionId`, owner id, Project id, Output token, Preview, Program, or Output state.
- Open the saved Show again.
- Status starts as `Saved`.
- Edit a text layer.
- Status changes to `Unsaved changes`.
- Rename the Show in the Designer or Operator topbar.
- Confirm the rename marks the Show as `Unsaved changes`.
- Click `Save Show`.
- Status becomes `Saving...` then `Saved`.
- Refresh, sign out, sign in, and open the same Show.
- Confirm the text edit persists.
- Confirm the renamed Show name persists in the Home card, topbar, exported filename, and exported JSON.
- In Operator, add or reorder Sequence rows.
- Status changes to `Unsaved changes`.
- Click `Save Show`.
- Refresh and open the same Show.
- Confirm Sequence changes persist.
- Load Preview, Take, Swap, and Clear actions do not become saved runtime state.
- Reopen the same Show and confirm Preview/Program are clear.
- Output remains blank until Take.
- Disable `PROJECT_PERSISTENCE_ENABLED=false` and restart.
- Home/Designer/Operator fall back to temporary/export-to-keep behavior.
- Output route still bypasses auth and has no chrome.
