# Design

Native paths are under `apps/native/src/`.

## Context

`changeViews` (`packages/shared/src/entities/feed/event/change/change.ts`) already answers a location change: `captionKey`, `metres`, `approximate` and `points` (up to two, each with `kind` block or parking and `variant` from, gone or pin). `changedIn` in `feed/change/changed.ts` drops the kinds in `UNLISTED`, today `location` and `topo`. `ChangeRow` draws a label with its values beside it, and a child of full width below them for a text. Its rows exist only once the sheet was opened.

`feed/place/map/` draws a new block on a still map: `BlockMap` measures itself, `Picture` shows a snapshot of the base map and `pictures.ts` keeps finished ones. The snapshot has one center and the fixed zoom 15, and the marker stands in the middle of the picture. The form of #1727 uses `BlockMap` and changes how its marker fades. A parking spot is only ever added or removed. Both are events of their own, with the coordinates in `metadata` and no change row. `line()` in `packages/shared/src/entities/feed/event/card/line.ts` reads them for a removal but not for an addition, so `changeViews` answers "Location updated" without points there. Only history from before the events cutover has a change row.

All reads are the synced streams the feed reads today. There is no write and no schema change.

## Checked before building by hand

| Option                                                 | Result                                                                                                             |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| MapLibre's snapshot with `bounds` in place of a center | Not used: it does not say which zoom it took, so the markers could not be placed on the picture                    |
| MapLibre's snapshot with a center and a zoom           | Used, as in the feed today. It takes fractions of a zoom                                                           |
| `BaseMap`, a live map                                  | Not used: one native map per row, for a picture nobody moves                                                       |
| `expo-maps`, Expo UI                                   | Not used: Apple's and Google's maps, not the base map every grnyte map draws on. Expo UI has no map                |
| `react-native-svg`                                     | Used for the dashed outline and the line: `Pin` and the topos draw with it                                         |
| `createView` in `map/camera/view.ts`                   | Used: its `fit` answers the center and the zoom that keep a padding free, with the limits and MapLibre's own count |
| `toMercator`, `plateOf`, `blockImage`                  | Used: the shared projection, a marker's shape and its image                                                        |

| Page, opened on 2026-12-28                                                                                | What the design takes from it                                                    | Difference                                                                                                       |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| [Apple: Maps](https://developer.apple.com/design/human-interface-guidelines/maps)                         | Annotations match the app; enough contrast on the map, for example a thin stroke | **Deviation:** a map should in general be interactive. This one is a still picture, as in the issue and the feed |
| [Apple: Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Short text in a row                                                              | **Deviation:** a row holds a picture of its whole width, as a new block does in the feed                         |
| [Material: Lists](https://m3.material.io/components/lists/guidelines)                                     | Trailing text for details; label and text at the same place in each row          | **Deviation:** pictures stand at the start of a row there; a map that small would show nothing                   |

**Effort: small to medium. Deviation: some**, and none that the feed's map of a new block does not have already.

## Decisions

1. **The sentence is a value beside the label.** `valuesOf` answers a location change with one side, as it does for a removed photo: the caption, then "Approximate", joined as its lists are. So the row, its wrapping in large text and `spokenChange` need nothing new, and the sentence is the same for the eye and the ear. The sketch on #1673 had it below the map: beside the label it stands where every other value stands, and it is readable when the sheet's half height cuts the map off.
2. **The map is the full-width child below.** `ChangeRow` draws `location/ChangedMap.tsx` for a location change with points. It is a picture for the eye only (`UNSPOKEN`), since the row says it.
3. **`StillMap` is what both maps share**, taken out of `BlockMap`: the measured box, the height that grows with the text, the ground, the `Picture` and the credit. It takes `points` and draws `children(spots)` over the picture, `spots` being where each point lies on it. `BlockMap` keeps its marker in the middle.
4. **`frame.ts` turns points into a picture**, a plain function with tests: `frameOf(points, width, height)` answers center, zoom and `spots`. It asks `createView` for the fit, with 30 % of the height free on every side, which is a marker and the credit. The largest zoom is the shared rules' 19 (MapLibre's 18), where the base map's tiles end, and 16 (MapLibre's 15, as today) for one spot or two on the same. The smallest is the view's own, and the spots come from the zoom that it settled on.
5. **Before `StillMap` is measured there are no spots**, so `children` gets an empty list. `BlockMap` ignores it: its marker stands in the middle of the box from the first frame, as today.
6. **What is drawn.** Now: the marker of the real map, with "?" for a rough guess. Before, or removed: the marker's outline alone, dashed, on a light ground, a circle for a block and a rounded square for parking. One rule for both: dashed means that it was here. The colors are the map theme's `label` on its `halo`, which every name on the map has, so both show in light and dark and nothing depends on color. A confirmed position has both points on one spot: only the marker shows.
7. **A move of some metres** shows both marks, overlapping below about 5.5 metres at 47° north (4 metres are 20 points at the largest zoom, and a marker is 27 wide), the new one on top.
8. **An added parking spot brings its coordinates.** `storedValue` in `line.ts` answers the metadata for an `add` that holds coordinates. An added spot then has a map on the web too, so `ownPaths` in `change/change.ts` gives each spot only the approach paths that start there. These two are the only parts outside the app. It is in this change because "Location set" could not be shown for parking without it.
9. **No limit on the number of maps, until it is measured.** The sheet mounts all its rows, and an entry has no largest number of edits, so 25 moved blocks take 25 snapshots at once. Most entries have one. A check with 25 on both phones decides: if the sheet stutters or a picture fails, `pictures.ts` takes them a few at a time.

## Subtracted first

`BlockMap` gives its box, height, picture and credit to `StillMap` and keeps its marker only, so nothing exists twice. `location` leaves `UNLISTED`, whose list then has one kind. No other code in these folders is without a user.

## Compared with the web

Kept: both pins, the dashed line, the five sentences, "Approximate", no map without coordinates. On purpose: the old pin is a dashed outline and not half transparent, a removed one is the same outline and not red (both say more without color); the sentence stands above the map; an old rough guess has no "?"; no approach paths; without a network the ground stays under the marks, as for a new block, where the web takes the map away.

## What the person sees change

| Change                                    | How it moves                                                                          | Reduced motion   |
| ----------------------------------------- | ------------------------------------------------------------------------------------- | ---------------- |
| The sheet opens, grows, closes            | The system's own, as today                                                            | The system's own |
| The "Show changes" row comes with a sync  | `fadeInLate`, as today. Now for an edit of a position too                             | At once          |
| The picture of the map arrives            | It fades in over the ground, as for a new block. The marks are there from the start   | The same fade    |
| The marks                                 | They do not: a pin that travels each time the sheet opens would say that it moves now | The same         |
| The window turns or the text size changes | The marks go to their new places at once, the new picture fades in                    | The same fade    |

## Risks

- A fraction of a zoom has not been tried with the snapshot on either platform: the first look checks that the marks lie where the map says, against the crossing of two streets (task 2.2).
- #1727 changes `BlockMap.tsx` too. Whoever is merged second rebases: its cross-fade stays inside `BlockMap`, so both fit.
