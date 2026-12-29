# Show a changed topo in "Show changes"

## Why

"Show changes" in the app's feed leaves out a changed topo, the last kind of change it cannot draw. An edit that changed nothing else has no "Show changes" at all, while the web shows the photo with the new lines and the old ones dashed.

## What Changes

- The sheet lists a changed topo of a block: the label, and beside it what happened: "Photo added", "Photo replaced", "Photo removed", "Photos reordered", "Lines updated", or the lines by route, "Drew Platte, Redrew Rampe, Erased Kante". An old entry that does not say what happened reads "Topo redrawn", as on the web.
- Below it the photo as it is now. After an edit of the lines it carries the lines that edit left behind, and dashed below them the ones it moved or erased. After an added or replaced photo it carries the lines of today.
- Without the photo on the device (deleted, or not synced) the words stand alone. A photo that does not load, or is offline, has the app's usual look of a missing photo.
- An edit that changed only a topo now has the "Show changes" row.
- A screen reader reads the row as one sentence: "Topo: Drew Platte, Redrew Rampe".

## Non-goals

- Opening the viewer from the sheet. The photo there is still.
- The web's look, the topo viewer and the topo on the route page.
- Marking which of several solid lines is the new one. The web does not either; the words name the route.
- What changed in the order of the photos, or the photo from before a replacement: neither is stored.

## Capabilities

None: the feed has no spec, and earlier feed changes did the same (`skip_specs`).

## Impact

- `apps/native/src/feed/change/`: a new folder `topo/`, and `changed.ts`, `values.ts`, `ChangeRow.tsx`, `ChangesSheet.tsx`.
- `apps/native/src/topo/drawing/`: a line can be a dashed one from before. `apps/native/src/topo/picture/TopoPicture.tsx`: it can stand still in a row. `apps/native/src/stories.test.ts`: the component that only reads is listed as one without a look.
- `packages/shared/src/entities/feed/event/change/change.ts`: a line to draw also carries its grade id, beside the band the web reads.
- Tables read: `topos`, `topo_routes`, `files`, `routes`, all synced already. No new message, and no change to the server, the sync, the queue, a URL or a remote function. Nothing is client-breaking.
