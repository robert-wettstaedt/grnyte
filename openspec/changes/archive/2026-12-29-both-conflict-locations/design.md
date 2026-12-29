# Design

Native paths are under `apps/native/src/`.

## Context

`LocationField` (`blocks/form/location/section/`) gets `at`, the chosen version, and `conflict`: `choice.side`, `choice.author`, `choice.you`, and `other`, the version that is not chosen. `other` is `undefined` until it is on the device and `null` without a location. `LocationPicture` draws `BlockMap` in a frame per platform and says "Location set".

`feed/place/map/StillMap.tsx` draws a still map around several points and tells its children where each lies. `frameOf` fits them with 30 % of the height free on every side. `feed/change/location/OldPlace.tsx` draws the dashed outline of a marker. "Show changes" uses all three.

The issue proposed to move the web's `pinFrame` to `packages/shared`. `frameOf` does the same already, so nothing moves and the web is not touched.

## Checked before building by hand

| Option                                          | Result                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------- |
| Expo UI                                         | Has no map                                                                      |
| `expo-maps`                                     | Not used: Apple's and Google's maps, not the base map every grnyte map draws on |
| `BaseMap` with MapLibre's markers and names     | Not used: a live map in a form row, for a picture nobody moves                  |
| `StillMap`, `frameOf`, `OldPlace`, `blockImage` | Used                                                                            |
| `SWAP` in `ui/motion/useLayoutMotion.ts`        | Used for the fade, as in `BlockMap`                                             |

| Page, opened on 2026-12-29                                                                    | What the design takes from it                                                                                 | Difference                                                                                               |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [Apple: Maps](https://developer.apple.com/design/human-interface-guidelines/maps)             | A selected element has an outline and a color of its own; annotations match the app; the credit stays visible | **Deviation:** a map should in general be interactive. This one is a still picture, as in the form today |
| [Material: Transitions](https://m3.material.io/styles/motion/transitions/transition-patterns) | Parts that stay on the screen do not travel                                                                   | None of its patterns is about a mark that changes in place: the app's own fade                           |

**Effort: small to medium. Deviation: small.**

## Decisions

1. **The points are always mine first, then theirs**, whichever is chosen. `frameOf` answers the same picture for both orders, so the map cannot jump on a switch, and its picture is not taken again.
2. **One name above, one below.** The northern location has its name above its mark, the other one below, so names never meet, even on one spot. On the same height mine is above. This does not depend on the choice, so no name moves on a switch.
3. **Room for the names.** The free edges are, at a text scale `s` of at most 2: above `22 + 16s` (half a mark 14, gap 4, name `16s`, 4 to the edge), below `26 + 30s` (the same and the credit), left and right a quarter of the width. A name is 12 points on a line of 16, grows with the text up to that scale, is at most half the width less 8, and ends in "…" beyond that. So it never touches the other one, and leaves the map only for places that do not fit at the smallest zoom, thousands of kilometres apart. The switch and the line above it show the whole name.
4. **144 points high**, times the text scale as today, as the web's preview is. In 120 points the edges leave 26, and `createView` ignores edges that leave less than 44.
5. **Chosen**: `blockImage`, with "?" for a rough guess, and the name in `onTint` on `tint`, semibold as both are. **Other**: `OldPlace` without its line, because nothing moved from one to the other, and the name in the map theme's `label` on its `halo`, as the credit has it. The shape of the mark says which one is chosen, so nothing depends on color. The chosen mark lies on top.
6. **On one spot** only the chosen mark is drawn, with both names: the outline would peek out from under it. This is the case where only the mark as a rough guess differs.
7. **The marks leave without a fade when the map goes** (`LayoutAnimationConfig skipExiting`), or their fade would hold the row open, as `BlockMap` has it. They arrive without one too, together with their map.
8. **`LocationPicture` becomes the frame alone**, with `label` and `children`, so that neither platform's file knows about conflicts. `LocationField` picks `BlockMap` or `BothMap`.
9. **The label** is the new message `blocks_edit_bothLocations`: "Locations: Mine (chosen) and Anna, 38 m apart", with `haversineMetres` and `formatMetres` of the shared package. The reader's units come from `useReader()` in `BlockScreen`, passed on as `imperial` as in the feed: the field's stories have no signed-in reader. The switch says a change of the choice itself, so nothing is announced.
10. **`theirsOf`** is taken out of `conflictWords`, which needs the time for its other half and keeps answering `theirs` through it. The name on the map and on the switch are then one rule.

## Subtracted first

`LocationPicture.tsx` and `LocationPicture.android.tsx` lose their map, their label and the `at` prop. `conflictWords` loses the rule for the name. Nothing else in these folders is without a user.

## Compared with the web

Kept: both locations, the names of the switch, violet for the chosen one, dashed for the other, a preview of 144 points. On purpose: the block's round marker in place of a pin, as on every map of the app; one name below, where the web's two names cover each other when the pins are close; a rough guess shows its "?", which the web's pins do not.

## What the person sees change

| Change                                                                   | How it moves                                                                                                                                                                                                                                              | Reduced motion                                                    |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| The other version arrives. The switch is there before it, not usable yet | The map is 24 points higher and shows another part of the world: Android moves the group (`moves`), iOS sets the height at once, together with the new picture. The marks and names are there with the map, without a fade of their own                   | At once                                                           |
| The choice changes                                                       | The outline of each stays, and the marker fades in or out over it (`SWAP`). The names stay, and their colors blend in 0.2 s. The map and all places stay                                                                                                  | The markers fade the same, the colors of the names change at once |
| The rough-guess switch is pressed                                        | The marks fade over. While the other version is chosen, its spot with the new mark becomes mine, so both lie on one spot: the outline goes, and the map frames that spot anew. Where only the mark differs, the choice can go to the other side, as today | The same fade                                                     |
| Mine is moved with "Adjust"                                              | The form is covered then. The marks stand at their new places, the new picture fades in, as today                                                                                                                                                         | The same fade                                                     |
| The chosen version has no location                                       | The map goes with its rows, as today                                                                                                                                                                                                                      | At once                                                           |
| The window turns, the text size changes                                  | The marks go to their new places at once, the new picture fades in, as today                                                                                                                                                                              | The same fade                                                     |

## Risks

- The growing row on iOS is a SwiftUI list row around a React Native view. If it jumps in the recording, the height is the thing to look at first.
