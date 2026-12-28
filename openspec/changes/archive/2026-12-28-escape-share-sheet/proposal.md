# Proposal

## Why

On a phone-sized window, one press of Escape in a sheet opened from the media viewer closes the sheet and the viewer together. Seen for Share and Source with real key presses at 375x667 in Chrome.

The viewer's dialog library listens for Escape before the phone sheet does, and keeps its own list of what is open. The sheet comes from another library, so the viewer believes that it is on top and closes. On desktop both come from the same library, and only the top one closes.

## What Changes

- `MediaViewer.svelte` ignores Escape while a phone sheet is open above it. It asks `getTopSheet()` in `Modal/layout/depth.ts`, which already lists the open phone sheets: a top sheet other than the one the viewer was opened from is above the viewer.
- The sheet still closes on that press, because its own listener is not affected. It gives focus back to the button in the viewer that opened it.
- This covers every sheet the viewer opens: Share, Source, ascent details and playback speed.

Alternatives not taken:

- **`chrome.sheetOpen`**, which already pauses the viewer's other shortcuts. It leaves out the details and speed sheets once a video has fallen back to the embedded player, and it is also on for the delete step, which does not need this.
- **Setting `closeOnEscape` from the open state of each sheet.** Two of the four states live in `MediaStage.svelte`, so they would have to be passed up.

## Non-goals

- #1746: keyboard focus in the viewer over the desktop day panel.
- Other shortcuts in the viewer, and Escape in sheets that are not opened from it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `media/viewer`: adds that closing a sheet or confirm step opened from the viewer leaves the viewer open.

## Impact

- Code: `MediaViewer.svelte` in `apps/web/src/lib/entities/guidebook/file/media/viewer/`, and the tests beside it.
- Desktop does not change: desktop panels and popovers are not in the list of open phone sheets.
- No route, table, URL, remote function, `manifest.id` or copy changes, so tabs already open are not affected by the deploy.
