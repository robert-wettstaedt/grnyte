## Why

After the server refuses an edit, the device's row keeps the refused value, marked `pending`, until the server's copy
replaces it. Offline, or while another write of the row is queued, the edit form opens on that row. It takes the refused
value as the value it loaded, finds nothing changed, sends nothing, and dismisses the notice: the edit is lost although
the form said it was saved (issue 1818).

## What Changes

- An edit form opened with a refused edit on a `pending` row takes each value that still shows the refused one back to
  what the edit had replaced, and uses that as the basis of its save. The values shown do not change.
- This holds for the area, block, route and ascent forms, including a route's tags and first ascensionists and a block's
  location.

## Non-goals

- The native app, which already does this.
- The topo editor, which has its own restore (issue 1984).
- "Move on the map" sends only the pin of a refused edit that changed more (issue 1986). Its pin is covered here.
- Any change to what is shown, to a URL, a remote function or a stored shape: open tabs are not affected.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/offline-edits`: a refused edit opened before the server's copy arrived is sent when saved.

## Impact

`apps/web` only: `editSession` and the edit forms of `areas`, `blocks`, `routes` and `ascents`. It reuses
`beforeWrites`, `restoreList` and `undone` of `packages/shared/src/forms/was.ts`. No table, mutator or copy changes.
