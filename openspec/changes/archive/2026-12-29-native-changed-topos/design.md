# Design

Native paths are under `apps/native/src/`.

## Context

`changeViews` (`packages/shared/src/entities/feed/event/change/change.ts`) already answers a topo change: `captionKey`, the routes in `added`, `redrawn` and `removed`, the photo as `image` and the `lines` to draw, where a `ghost` is a line from before the edit. It answers `image` and `lines` only when its context holds the topo by id (`ctx.topos`), which the app does not pass. `changedIn` in `feed/change/changed.ts` drops the kinds in `UNLISTED`, today only `topo`. `ChangeRow` draws a label with values beside it and, for a text or a position, a child of full width below. Its rows exist only once the sheet was opened.

`topo/picture/TopoPicture.tsx` is the topo on the route page: the photo with its lines, how it loads, fails and is offline, all inside a button that opens the viewer. `topo/drawing/draw.ts` turns lines into what `TopoDrawing` paints and knows no dashed line. `topo/data/topoQuery.ts` has the SQL for all topos of a block (`toposIn`) and its reader (`toposOf`).

A topo change is an event on the block, so the line's `objectId` is the block. Which of its topos it was is in `decoded.change.topoId`; a reorder names none.

All reads are the synced streams the device has today. There is no write and no schema change.

## Checked before building by hand

| Option                                 | Result                                                                                                     |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `TopoPicture`                          | Used, without `onOpen`: loading, a missing photo and offline are the same everywhere                       |
| `TopoThumbnail`                        | Not used: it cuts a small square around one line                                                           |
| `react-native-svg`'s `strokeDasharray` | Used for a line from before, as for an old position                                                        |
| `toposIn`, `toposOf`                   | Used as they are, with the blocks of the topos the lines name                                              |
| Expo UI                                | Has no image with a drawing over it; its lists hold short rows. The sheet's rows are the app's own already |

| Page, opened on 2026-12-29                                                                                | What the design takes from it                                                              | Difference                                                                                                           |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| [Apple: Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Short text in a row                                                                        | **Deviation:** a row holds a large picture, as a changed position does                                               |
| [Apple: Images](https://developer.apple.com/design/human-interface-guidelines/images)                     | Enough pixels for the screen                                                               | None: the 1024 pixel version, as on the route page                                                                   |
| [Material: Lists](https://m3.material.io/components/lists/guidelines)                                     | Pictures at the leading edge, not in the middle of a row; a list may be there only to read | **Deviation:** the picture stands below the label and is large; at the size of a thumbnail no line could be compared |

**Effort: small to medium. Deviation: some**, and none that the changed position does not have already.

## Decisions

1. **The words are the value beside the label**, as for a position: `valuesOf` answers one side, the caption and then each line by route, joined as its lists are. So the spoken sentence needs nothing new. Each line stands on a label of its own (`feed/change/topo/LineLabels.tsx`), as the owner chose after seeing the plain words: green for drawn, gray for redrawn, red for erased, in colors the app already has. The text keeps the text color, and the words say it too, so nothing depends on color. A caption stays plain, as on the web. A route without a name is "Unnamed". The caption "Photo removed" takes the word for a photo as its parameter.
2. **`WithTopos` reads the topos of the whole sheet once**, by the topo ids its lines name, and hands them to the list as the map `changeViews` takes. It goes from each topo to the block that holds it today and not from the event's block: when two blocks are merged, their topos move and the edits stay on the block that is gone. The web asks by the event's block and shows no photo there. `ChangesSheet` always puts it around its list, so that the list keeps its place when an open entry gets its first topo; only a list with topos waits. It is a watched query, so a photo that syncs later appears. A deleted block leaves the device but its topos stay, so the read asks for the block too, and such an edit has its words only. The SQL is `toposIn` over those blocks; `blockToposQuery` is not used, since it starts from one block and reads its name.
3. **`changeOf(line, topos)`** passes them on. `UNLISTED` and `ListedChange` go: every kind is listed.
4. **`TopoPicture` without `onOpen` is a still picture in a row**: not a button, no symbol for opening, at the leading edge and at most 264 high, against 352 on a page. A 4:3 photo then fills the row on most phones, and when the sheet opens at half height most of the photo shows below the title, the heading and the words. `feed/change/topo/ChangedTopo.tsx` places it and keeps it from the screen reader, since the row says it.
5. **A line from before is `ghost` on `LineInput` and `DrawnLine`**: dashed up to its end marker, which stays solid because a dashed arrow loses a leg, no start holds, painted below the others because it comes first in the list. It has no grade, so it is in the neutral gray. Dashes say "it was here", as for a position, so nothing depends on color. Unlike the web it is not half transparent as a group: such a group costs a picture of the whole drawing on Android.
6. **`ChangeTopoLine` gets `gradeFk` beside `band`.** The app's drawing takes the grade id everywhere; the web keeps reading the band. The alternative, a second kind of line in the app's drawing, would touch the viewer and the route page.
7. **Until the read answers, the whole list waits.** It is a read of the device that takes some milliseconds while the sheet still comes up, so no row is seen to grow. No place is kept: the photo's shape comes with the same answer.
8. **No limit on the number of photos, until it is measured** with 25 in one entry, as for the maps.

## Subtracted first

`UNLISTED`, its type and its test go. Nothing in `TopoPicture` is written a second time for the sheet.

## Compared with the web

Kept: the photo, the dashed lines, every sentence, no photo for a removal, a reorder and an old entry. On purpose: the labels stand above the photo, where every other value stands, and not below it; the photo is larger; the dashed line is not half transparent; a photo that does not load keeps its lines on the empty ground, as on the route page; a topo of a merged block still has its photo.

## What the person sees change

| Change                                   | How it moves                                                                                                     | Reduced motion                |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| The sheet opens, grows, closes           | The system's own, as today                                                                                       | The system's own              |
| The "Show changes" row comes with a sync | `fadeInLate`, as today. Now for an edit of a topo too                                                            | At once                       |
| The photo arrives                        | It fades in over the pulsing ground, as on the route page. The lines need only the first layout                  | At once                       |
| A photo that was seen before             | It is there at once, as on the route page                                                                        | The same                      |
| The lines                                | They do not: a line that draws itself each time the sheet opens would say that it is drawn now                   | The same                      |
| The photo fails                          | The ground stops pulsing and the words for a missing photo stand on it, as on the route page                     | The same                      |
| A photo without a stored size arrives    | Its place is 4:3 until then and takes the photo's shape at once, as on the route page. Only old photos have none | The same                      |
| A topo syncs while the sheet is open     | The row grows at once and the photo fades in. Rare                                                               | The row and the photo at once |
