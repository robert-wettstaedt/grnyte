# Design

Paths are under `apps/native/src/` unless they start with `packages/` or `apps/`. The explore tab and the real place
sheet do not exist yet: `temp/map/MapScreen.tsx` is a temporary screen with a stand-in sheet, replaced by #1272 and
#1291. What this change builds lives outside `temp/`, so those screens take it over.

## 1. Camera

`createCamera` works on a `CameraView`: a view it can ask for its centre and zoom at once, in EPSG:3857 metres and
256 px zooms. MapLibre answers through promises, and its zoom is one less. So `map/camera/view.ts` (new) adapts it:

- It holds the last view, `{ centre, zoom }`, fed by `onRegionIsChanging` and `onRegionDidChange`, and by each move it
  starts, so two moves in a row build on each other.
- `animate` and `fit` compute the centre and zoom and call `setStop`, with an easing: without one Android jumps. `fit`
  computes them itself because MapLibre's `fitBounds` takes no largest zoom: the zoom at which the extent fills what
  the padding leaves free, at most `maxZoom`, and the centre moved by half the padding's imbalance.
- A `fit` without padding, which is how `fitContent` calls it, uses the padding the map was given for its content.
- `done` runs once the move's duration has passed. `setStop` settles when a move starts, not when it ends.
- Before the map is mounted a move only sets the view held here, and that view becomes the camera's
  `initialViewState`. The first frame is then already framed, with no jump.

`MarkerMap` measures itself first, then mounts the map. It owns one `createCamera(BLOCK_LABEL_ZOOM)` and feeds it as
the web's `Map.svelte` does:

| Event                                                                           | Call          |
| ------------------------------------------------------------------------------- | ------------- |
| places arrive or change, and there is no focus                                  | `fitContent`  |
| `asked` changes: a place opened from outside, or "Show on map"                  | `claim`       |
| there is a focus: the asked place is among the places, or open as it was opened | `applyFocus`  |
| `onRegionWillChange` or `onRegionIsChanging` by a hand                          | `readerMoved` |
| a tap on a place                                                                | `reveal`      |
| zoom buttons                                                                    | `zoomBy`      |

An asked place that is missing or has no location gives no focus, so the content is framed under its claim, as on the
web.

`asked` is `{ key, request }`: the place's key and a count of requests, so asking again claims again. The focus comes
from `packages/shared/src/map/focus.ts` (new), taken from the web's `framing`: a block or parking spot at
`ENTITY_FOCUS_ZOOM` at least, or a box. The web passes the box around an area's blocks, the app the one around its
outline. `markers/selection.ts` keeps the boxes it builds and loses its own copy of the move, which `reveal` makes.

`EXPO_PUBLIC_MAP_AT`, the start used for measuring, is applied as a focus (centre and zoom)
under a `reader` claim, so no later framing replaces it.

The camera's last zoom is 23 as the shared rules count, 22 in MapLibre's, the last one region layers already use.
`bands.ts` gives no marker layer past 24.

`userInteraction` decides what a hand did. Logged on both: on iOS a pan and a pinch carry it at every step, on Android
a pan and a double tap, and on neither the framing or a zoom button does. A pinch on Android was not logged.

Where next to nothing stays free, on a phone held sideways, a framed area is fitted into the whole side and centred in
the free strip: fitted into the strip, it would show half a country.

A tapped place is also kept clear of the column of buttons over the map, which stays beside an open place.

## 2. Shared rules

Moved with their tests where they have some, web imports changed, no copy left. `grade`, `GradingScale` and
`FirstAscensionistGroup`, the plain types these need, move with them; the web's `dto.ts` files export them from there.

| From `apps/web/src/lib/`                                                                                                                           | To `packages/shared/src/`                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `map/explore/filter.ts`: the types and `isParsedFilterActive`, with `AscentStatus` and `RouteFilter`, the filter's own fields of `RouteListFilter` | `map/explore/filter.ts`. Reading and writing the address stays in the web: the app has none, and shared code no `URLSearchParams` |
| `map/explore/narrow.ts`                                                                                                                            | `map/explore/narrow.ts`                                                                                                           |
| `map/explore/summary.ts`                                                                                                                           | `map/explore/summary.ts`                                                                                                          |
| the ascent and favourite test in `filteredRoutes.svelte.ts`                                                                                        | `map/explore/own.ts`: `ownRoutes(parsed, ascents, favourites)` gives the test for one route                                       |
| `filterParameters` in the route's `resources.svelte.ts`                                                                                            | `map/explore/parameters.ts`, `regionFk` and the area's token passed in                                                            |
| `attributes/grade/scale/label.ts`, and from `GradeRange.svelte` the rung of a grade, the bars' sums and the bounds a range stores                  | `entities/guidebook/grade/label.ts` and `range.ts`                                                                                |
| `groupFirstAscensionists`                                                                                                                          | `entities/guidebook/firstAscensionist/group.ts`, the locale passed in                                                             |
| `DEFAULT_TAGS` and `allRegionTags` in `tagVocabulary.ts`, the reading of stored tags in `settings.ts`                                              | `entities/membership/region/tags.ts`, over lists of tags                                                                          |

## 3. Narrowing

All reads are the device's synced tables; nothing is written.

- `map/explore/state.tsx` (new): a provider like `MapLayersProvider`, mounted beside it, with the parsed filter, the
  search text and their setters. The map, the filter route and the note share it.
- Counts come the web's way. No filter, a grade range and "to do" are answered from the blocks' summaries
  (`answersFromSummary`, `countsFromSummary`, `withoutRoutes`), the last less the reader's own sends. Any other filter
  reads `ROUTE_MAP_SQL` with its parameters, and the reader's ascents or favourites when it asks for them.
- A search of two or more characters reads `ROUTE_MAP_SQL` under the same filter and keeps the blocks of the routes
  that match (`matchesText`).
- `map/explore/matches.ts` (new) turns those rows into counts and blocks; `useMatches.ts` (new) reads them. `useQuery`
  has no switch, so a read that is not needed runs a statement without rows.
- The search text is applied 250 ms after the last key, as on the web. While a changed filter's rows are still being
  read, the map keeps the last answer whole: old rows never meet a new filter.
- Routes sync after blocks. Until the `guidebook` stream has synced once (`region_activity` too, where the filter
  reads ascents, favourites or beta), an answer from rows is not whole: the map draws what it has, the note says
  "Loading map…", and the sheet gives no route count and no bars. No filter and a grade range need neither stream. "To
  do" needs both: an ascent names only its route, so the reader's sent routes are read by id for their block and grade,
  and nothing but those.
- `usePlaces` returns nothing at all until the blocks and areas are read, and an empty list when nothing matches. So a
  search without a match empties the map and leaves the map, its camera, the field and the filter in place.
- `placesOf` takes the narrowing, runs `narrowBlocks` on its located blocks, and lays areas, sectors and donuts out
  from what is left. For `narrowBlocks` alone it hands over each block's whole chain of areas, built from the area rows,
  so an open area keeps its blocks at any depth. The layout keeps the two levels `areaShapes` and `crowdedTops` rely on. `usePlaces` reads `description` too, which the search matches.
- An open area can stop being drawn when a narrowed region is no longer crowded. Its sheet stays open on the place as
  it was opened, as long as its area exists, and "Show on map" frames that place.
- The blocks are narrowed first, and the places are laid out from what is left. Where the same blocks are left, as when a
  drawn place is opened, `narrow` hands back the same array and nothing is laid out again: a tap on `Volume Test` under
  a search took 1.1 s before, and 0.5 s after. Every read compares only the columns it uses (`map/rows.ts`), so a write
  to another one lays out nothing either.
- Counts of an open place are the filter's, so an open block without a match shows 0, as on the web. Parking is never
  narrowed.

## 4. Controls

React Native core only, a named departure from `add-native-app` decision 9, which makes small controls Expo UI.
`@expo/ui` is not in the app, and adding it needs a native build. #1332 opens this same sheet and inherits the choice.

- `map/MapButton.tsx` (new): `LayersButton`'s round button with label, symbol and press as props, for the layers button
  and the zoom buttons. `LayersButton.tsx` goes.
- `map/explore/SearchField.tsx` (new): a `TextInput` with a clear button and the filter button, which carries a dot and
  "Filters on" for a screen reader while a filter is on. Return closes the keyboard.
- `app/map-filter.tsx` (new), a form sheet at half and full height, holding `map/explore/FilterSheet.tsx` (new). It
  edits a draft; Apply writes it, Reset clears the filter, both close. Its title carries the count of matching routes.
- `SheetPage` gets an optional subtitle and an optional row of actions in its fixed header. A search field in it scrolls
  up to that header when it gets the focus and when the keyboard shows (`useToTop`), or its results lie under the
  keyboard: focus alone misses a turn of the phone, and a second tap after Back hid the keyboard. On a phone held
  sideways only the title and Close stay on top, since beside the keyboard the whole header would leave no room.
- Fields, one new component each under `map/explore/fields/`: `GradeRange` (bars, and two thumbs that
  take the touch, each `adjustable` for a screen reader), `Chips` (one choice or several: ascent status, favourites,
  media, tags), `Rating`, `FirstAscensionists`, and `Section`, which folds and shows its value in its header.
- `map/explore/NarrowedNote.tsx` (new): the note over an open place, with the web's texts and its clear button. It is
  announced with its meaning (`map_searchMatches` and its siblings) when it appears. While the map loads it says so
  instead, on every screen of the map.

Copy: every text exists in both catalogues, so no key is added. The route count is a plural entry, which the app
cannot format before the language runtime (#1301); a small helper picks the English form until then.

## 5. What the markers change left to this one

Both bring the app to what the web does and `map/markers` asks for.

- An outline its own marker covers is not drawn: from the zoom where the marker is in full view until the outline is
  larger (`isCovered`'s rule) or the marker has handed over, whichever comes first. Before that it is a preview with no
  marker over it, and stays. `features.ts` gives each outline the end of that stretch, and the layers filter by it. The
  selected outline has a layer of its own and follows the same rule with its own zooms.
- Names that always show make room for the selected name. Only those whose box meets it are placed again, by
  `placeNames` with the selected name and all others settled. `settled` is a flag today and means "below"; it becomes
  the side a name is held on, and the web passes "below". Placing all of them again took half a second on
  `Volume Test`, the seeded region with thousands of places (`seed-volume.ts`).

## What goes first

Removed before anything is built on it: `selectionMove`'s own arithmetic (`reveal` has it), `MapScreen`'s bounds,
`LayersButton.tsx`, and in the web the parts `Filter.svelte`, `GradeRange.svelte`, `cameraTarget.ts`,
`filteredRoutes.svelte.ts` and `resources.svelte.ts` hand over.

## Risks

- A filter on `Volume Test` lays thousands of places out again: 1.7 s on the phone in a debug build, most of it placing
  the names, in one uninterruptible function. `useDeferredValue` cannot split that, so making it cheaper is #1471.
- A drag on a thumb inside a scrolling sheet can scroll or close the sheet. The thumb claims
  every touch that starts on it and never gives it back.
