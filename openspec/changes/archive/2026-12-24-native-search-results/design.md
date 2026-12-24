# Design

Paths are under `apps/native/src/`. "Place branch" is #1272, which this builds on and which is not merged yet: branch `feature/1272-native-map-sheet`, read on
2026-12-24.

## 1. Two steps, one list

1. **Typing.** The field has been focused and the list not left yet. On a phone, upright or sideways, the list covers the map
   from the field down (`SearchCover`). In a window with a panel the same `SearchCover` has the panel's frame and look and lies above
   the place panel, with the map free beside it. A phone held sideways gets the cover above its card. The history is not
   touched while typing, so a place that was open shows again when typing ends without a result, and the covered panel's
   Close and swipe cannot be reached.
2. **Results.** After the keyboard's Search key the list is a step of the place history, in the place's sheet, card or panel.

`ResultList` draws the rows in both. The web needs two lists because its dropdown and its results page are different places;
here they would hold the same rows.

`typing` is a boolean beside the history in `map/place/places.tsx`, the same in every window, and not the field's focus: dragging the list closes the
keyboard, and on Android that also takes the focus (`PillField.android.tsx`), but the list stays.

| Event                                                      | Then                                                                 |
| ---------------------------------------------------------- | -------------------------------------------------------------------- |
| Field gets the focus                                       | typing                                                               |
| Field gets the focus while the results show                | typing again, over the results                                       |
| Search key with text                                       | results; the text is remembered                                      |
| Search key without text                                    | `endSearch`, as the X beside iOS's field                             |
| A result is tapped                                         | results, then the place on top of it; the text is remembered         |
| A marker or a link opens a place while typing              | as a tapped result: results, then the place on top; typing ends      |
| A recent search is tapped                                  | its text goes into the field; still typing                           |
| Android back or arrow while the keyboard is up             | the keyboard closes, still typing                                    |
| Android back or arrow after that; the X beside iOS's field | `endSearch`: text and results step gone, a place that was open stays |
| The text is cleared by the field's own X                   | still typing if it was, else the list leaves and an open place stays |

## 2. The list as a step of the history

`map/place/history.ts` holds the places opened as `{ id, key, view? }`. The list becomes one more visit with the key
`results`, always the first. The sheet, the panel, the card, the scroll position, the heights, the turned phone and the
swipe back then work for it as for a place. New, all pure:

- `showResults(history, submitted)`: the results alone, a new visit, so its list starts at the top. Places open before are
  dropped. From the Search key (`submitted`) it also sets `move.request`, as `showAgain` does; from a tapped result it does not.

`PlacePage` keeps its one header and its one `ScrollView` for that key and changes only what they hold: "6 results" as the
title ("Search" while the text is empty), no kind, no fact line, and `ResultList` in place of `PlaceBody`. A second
`ScrollView` could neither be dragged nor scrolled in Android's sheet (`PlaceStack.android.tsx`), so `ResultList` is rows
without a scroll view of its own, and `SearchCover` wraps it in one. `openPlace` and
`entityOf` find no place for it, so nothing is marked. When the results leave by Close or back, the Explore screen empties
the field through a new `clear()` of `SearchRowRef`, and the text with it.

`wanted` in `places.tsx` turns false while typing on a phone, so the sheet of an open place leaves first, as it does for the
filter. `barHidden` turns true: the list takes the tab bar's room, as a place does.

## 3. What is found

`map/explore/results/find.ts`, plain functions with Node tests against the device database, as `match/matches.ts`:

- Three reads, for areas, blocks and routes, of the columns a row shows: name, description, type or order, grade, block, and
  the names for its second line. They do not use the map's reads: those follow the route filter, which results must not
  (`map/marker-search`), and `useMatches` answers only after the map is laid out.
- SQLite's `like` folds only ASCII, so "Übung" would not find "übung". The needle goes to SQL with every run of non-ASCII
  letters as `%` and `%`, `_` and `\` escaped: that finds too much, never too little. `matchesText` then decides.
- Order: `matchScore` (exact, start of name, start of a word, inside, description only), then areas, blocks, routes, then the
  better rated route, the shorter name, and the alphabet. `score.ts` moves from the web's search page to
  `packages/shared/src/map/explore/`; the web imports it from there.
- Areas and blocks from one letter, routes from two (`ROUTES_FROM`, see Risks), as the markers do (`MIN_SEARCH`).
- Typed text waits 100 ms. The last answer stays until the next is there.
- 50 rows are drawn, then "N more. Refine your search", as the climbers' list does. No virtual list: Android's sheet scrolls
  with one `ScrollView` that stays (place branch, `PlaceStack.android.tsx`), and the best 50 of a ranked list are enough.

States: loading placeholders only until the first answer; "No results for ..." once the streams `map` and `guidebook` have
synced; "Loading..." before that.

## 4. A row

`ResultRow`: the kind's icon, the name, a second line, and for a route its grade at the end with its
rating under it: three small stars, filled up to the rating, as the web's `RouteRow` on its results page. A route nobody
has rated shows three empty stars, as on the web: the lowest rating is one star, so empty cannot be read as a bad one. The second line is the area for a
block, "area, block" for a route, the parent for an area, and the region in front once the reader has several. The whole row is
one button with one label: kind, name, grade, rating, second line. A name takes two lines before it is cut.

The kind is area, sector, block or route; a sector is never shown as an area. It is drawn as the place sheet's
header draws it: the kind's icon, and the kind's word darker and heavier at the start of the grey line, no pill. Both come
from `kindOf` in `map/sheet/kind.ts` of the place branch, which takes area, sector, block and route and adds no label of its
own. None is built here.

A route row calls `notYet('route-page')` (`ui/notYet.ts`, a new name in `ui/gaps.ts`): a toast says "Not built yet.", and the
list, the keyboard and the field stay as they are. #1333 deletes the name and opens the route's page there.

## 5. Recent searches

A device-only table `recent_searches (text, used_at)` in `packages/shared/src/powersync/localTables.ts`, at most 8, one per
text whatever its case. Sign-out clears the account's database with it, so nothing about storage is added to `wipe`. Each row
has a remove button and the heading has Clear: Apple asks for a way to clear a shown history.

The web keeps its own in the browser's storage. The two are not synced.

## 6. The map

- It narrows while typing, as today. Under the cover nobody sees it; the work is done by the time the sheet comes.
- On the Search key, if no match is in view, the camera frames the matches, once their markers are known: a claim
  of the kind `entity` with the key `search:<request>` in `MarkerMap`, by the rule for an open place. The request is the
  history's `move.request`, which only the Search key sets for the results and which `back` and `close` replace or drop: so
  closing a place back to the list claims nothing, a result tapped while typing claims nothing for the list, and each press of
  the Search key claims anew. If one is in view it does not move. That is a new owner
  of the camera and a new act that takes it: the delta of `map/camera-ownership` says so. A reader who moves the map before
  the markers are known keeps their framing, as that spec asks of every late arrival.
- A match is on the map through its place: an area or a block itself, a route through its block. Only places the map draws
  count, so a match the route filter hides, or one without a position, is neither in view nor a centre. "In view" is the
  part of the map that the sheet at half height, the card or the panel leaves free: the insets an open place is framed
  with. `isOnScreen` in `markers/layout/selection.ts` counts a marker under the sheet too, so the rule is a function of its own.
- The centre is the best match that is drawn. With none drawn the map does not move.
  It frames that match and every drawn match within 50 km of it, never closer than an opened place. Matches further away are
  left to the list, so results across a continent do not zoom the map out to it. `contentExtent` has the like rule around the
  median; here the best match is the centre, because it is the first row. 50 km is a guess to try on a device. Apple's and Google's
  apps move more often; grnyte's readers search for a name near where they already look.
- A result frames its place (`open`). A tapped marker only keeps it in view (`tap`), and goes on top of the results too.
- While the cover is up the map is hidden from screen readers.

## 7. The field

- **iOS**: `onSearchButtonPress` for the Search key, `onCancelButtonPress` for the X beside the field. The header is
  transparent and drawn by the system, so the cover starts under it and pads its list by the header's height.
- **Android**: `PillField` takes `onSubmit` (the keyboard's `search` action) and `onBack`, which turns the search icon into an
  arrow. The climbers' search passes neither and stays as it is. System back is a `BackHandler` in `SearchCover`, which every window has while typing.
- The number of results is spoken once the text rests for a second: a live region on Android, an announcement on iOS.

## 8. Files

`map/explore/results/`, seven modules: `find`, `useResults`, `recents`, `ResultList`, `ResultRow`, `RecentList`,
`SearchCover`. `PlacePage` in `map/place/body/` is changed, with no new module there. `map/explore/` then has seven.

## Compared with the web app

| Web                                                | App                                  | Why                                       |
| -------------------------------------------------- | ------------------------------------ | ----------------------------------------- |
| Suggestions in a dropdown, and a results page      | one list                             | same rows twice                           |
| Grouped by kind, with "Top results" and "Show all" | one order, a kind's icon in each row | the best match is first without scrolling |
| 6 or 20 of each kind                               | the best 50 of all                   | one order needs one limit                 |
| People                                             | not listed                           | no page to open yet                       |
| Recent searches, recently viewed, newly added      | recent searches                      | the issue asks for these                  |
| Enter opens the highlighted suggestion             | Search shows the list with the map   | touch has no highlight                    |
| Results ignore the route filter                    | the same                             |                                           |

## Compared with Apple Maps and Google Maps

From knowledge of both apps, not driven for this plan: no phone or simulator was free. Task 3.1 checks it on the phone.

| Both or one                                           | App                     | Why                                             |
| ----------------------------------------------------- | ----------------------- | ----------------------------------------------- |
| List fills the screen while typing (both)             | the same                |                                                 |
| After searching, map above and list in a sheet (both) | the same                |                                                 |
| Closing a place returns to the results (both)         | the same                |                                                 |
| Search field at the bottom, in the sheet (Apple)      | at the top              | decided with #1289                              |
| Filter chips above the results (Google)               | the filter button       | decided with #1289, no chips                    |
| "Search this area" after moving the map               | none                    | every region is searched at once, on the device |
| Suggestions differ from results                       | the same rows           | a guidebook has no categories to suggest        |
| The map always moves to the results                   | only if none is in view | section 6                                       |

## Guidelines read

| Page                                                                                                | Follows                                                                                                          | Differs                                                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Apple, Search fields](https://developer.apple.com/design/human-interface-guidelines/search-fields) | search at once while typing; recent searches before; most relevant first                                         | field at the top, where Apple prefers the bottom "if there's room" (decided with #1289); no categories and no scope bar, both "consider"; placeholder is a short "Search", because the system's field cuts a longer one |
| [Apple, Searching](https://developer.apple.com/design/human-interface-guidelines/searching)         | one place to search; a way to clear the history                                                                  | the placeholder does not name the scope; no Spotlight                                                                                                                                                                   |
| [Apple, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)               | one sheet at a time; half height first; grabber                                                                  | Close at the trailing side, no swipe to dismiss (both decided with #1272). Closing a place shows the list again: one sheet whose content goes back, not a second sheet                                                  |
| [Material 3, Search, guidelines](https://m3.material.io/components/search/guidelines)               | full screen in compact windows; back arrow; text stays visible and unfocused after searching; list below the bar | in wide windows a panel beside the map, not a docked list with a scrim: the map stays usable. After searching the list is a sheet, not full screen                                                                      |
| [Material 3, Search, specs](https://m3.material.io/components/search/specs)                         | colours; at most 720 dp wide                                                                                     | the bar is 48 dp high, not 56, and its margin is 12 dp also when unfocused, not 24 (Google Maps' measures, decided with #1289)                                                                                          |
| [Material 3, Search, accessibility](https://m3.material.io/components/search/accessibility)         | new results are announced; the list is a list                                                                    | none                                                                                                                                                                                                                    |
| [Material 3, Bottom sheets](https://m3.material.io/components/bottom-sheets/guidelines)             | the handle steps through the heights                                                                             | no collapse icon at full height, as #1272                                                                                                                                                                               |
| [Material 3, Lists](https://m3.material.io/components/lists/guidelines)                             | leading icon, supporting text, grade as trailing text, edge to edge                                              | none                                                                                                                                                                                                                    |

## Risks

- **iOS: a search in use and a sheet.** The system's search is itself a presented controller, and `RNSScreenStack` dismisses
  presented controllers that are not its own. A review screenshot of the place branch shows a field with text above an open
  sheet, so the two go together at rest. Not seen yet: the sheet coming right from the Search key. Task 2.7 tries that before the
  field and the page are wired (2.9, 2.10). Way out: end the system's search first and put the text back with `setText`.
- **Speed.** The reads scan every route: views over JSON columns cannot use an index for text inside a name. Task 1.3 measures
  on the very large test region. Above 200 ms on the phone, routes start at two letters.
  Measured on a desktop over 30,000 routes and 4,000 blocks: one letter that matches every row takes about 200 ms to read
  and 45 ms to rank, a text with 11 matches 30 ms. Finding the rows is 25 ms of that, the rest is handing them over, so a
  cap on the rows read helps more than a longer wait.
  Measured on a phone over 8,000 routes: one letter that matches 9,400 rows took 8 s, of which 5 s went to ranking, because
  `localeCompare` builds a collator on every call. With one shared collator ranking takes 0.9 s and the whole answer 4 s,
  so routes start at two letters: one letter then answers in 0.8 s, two or more letters in 0.2 to 1 s.
- **The place branch moves.** Sections 2, 4 and 7 name its files as of 2026-12-24. Task 2.0 reads them again.
- Known gap on a tablet with iOS: the typing list is below the field on the right, the results and a place are in the
  panel on the left. The system places its search field, and it leaves its search when a row beside it is touched, so a
  closed place returns to the results and not to the typing list.
