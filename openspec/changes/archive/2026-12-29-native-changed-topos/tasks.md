# Tasks

Native paths are under `apps/native/src/`.

## 1. The rules

- [x] 1.1 Test first in `packages/shared/src/entities/feed/event/change/change.test.ts`: a live line carries its grade id, a line from before none. Seen red, then add `gradeFk` to `ChangeTopoLine` in `change.ts`.
- [x] 1.2 Test first in `topo/drawing/draw.test.ts`: a line from before is marked as one, is in the neutral color, and adds no start hold, also where it starts on the hold of a line of today. Seen red, then change `topo/drawing/draw.ts`.
- [x] 1.3 Test first in `feed/change/changed.test.ts`: an edit that changed only a topo is listed, for lines, an added photo, a removed photo and a reorder; `changeOf` with the block's topos has the photo and without them only the words. In `feed/change/values.test.ts`: each caption with "Topo redrawn" of an old entry, the routes that were drawn, redrawn and erased, one without a name, and what is said. Seen red, then remove `UNLISTED` and `ListedChange` from `changed.ts` and add the kind to `values.ts`.
- [x] 1.4 Test first: create `feed/change/topo/topos.test.ts` on the device database of `topoQuery.test.ts`: the topos named by id in the shape `changeViews` takes, of two blocks at once, one that moved to another block, and an empty map for an id that is not there. Seen red, then create `feed/change/topo/topos.ts` on `toposIn` and `toposOf`.
  - Apply note: one row per block; the outer alias must not be `t`, `tr`, `f` or `drawn`, which `toposIn` uses.

## 2. The look

- [x] 2.1 Draw a line from before dashed in `topo/drawing/TopoLine.tsx`, with a story in `TopoDrawing.stories.tsx`: moved, erased and unchanged lines on one photo. Verify: the story on both systems, and the other stories of the drawing look as before.
- [x] 2.2 Let `topo/picture/TopoPicture.tsx` stand still without `onOpen`, with stories: wide, upright, missing, offline. Verify: its stories with `onOpen` look as before.
- [x] 2.3 Create `feed/change/topo/ChangedTopo.tsx` with `ChangedTopo.stories.tsx`, and `feed/change/topo/WithTopos.tsx`, which goes into `NO_LOOK` of `src/stories.test.ts` as `WithReferences` did. Use them in `ChangeRow.tsx` and `ChangesSheet.tsx`. Verify: `src/stories.test.ts`.
  - Apply note: the whole list waits for the read, not one row, so nothing in it moves. A read that fails shows the words.
- [x] 2.4 Add stories to `ChangesRow.stories.tsx`, on a story database that holds a block's topos: every sentence there is, and 25 topos. Verify: the sheet of each opens on both systems.
- [x] 2.5 Show the owner a first screenshot of iPhone and Android.
- [x] 2.6 Update the `src/feed/` and `src/topo/` paragraphs in `apps/native/AGENTS.md`. Verify: they name `change/topo/` and the still picture.

## 3. Verification

- [x] 3.1 Prettier, eslint, the shared, native and web feed tests and the native `src/stories.test.ts`, typecheck of all three, `lint:unused`, `lint:duplication`, `lint:health`. No new message: `packages/shared/messages/` is unchanged.
- [x] 3.2 `/grnyte-verify-native` on iPhone and Android: both themes, both languages, landscape, tablet, foldable, smallest and largest text, a missing photo and offline, screen reader, and the sheet with 25 topos: how long until it is open and until the photos are there.
- [x] 3.3 Look at a redrawn topo on the web at 375x667 and 1280x800, in the web's Storybook: the shared rule changed, its look must not.
- [x] 3.4 Recordings of the motion table in `design.md`, with reduced motion too. Verify in them that the row is not seen to grow when the sheet opens.
  - Apply note: nothing in the list may move, not only the row. A photo without a stored size gets its lines with the photo, and that can be a new photo too.

## Discovered
