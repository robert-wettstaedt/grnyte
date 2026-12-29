# The map search shows its first results without building all of them

## Why

Each answer of the map search builds up to 50 rows at once. Measured in a release build on the Android phone (#1826): with 50 routes the new rows show 568 ms after the last letter, with 10 after 299 ms. While someone types, 50 rows hold up 11 or 12 frames for 77 to 200 ms, 10 rows one at most. Without the keyboard eleven rows are in view, with it six.

## What Changes

- A new answer first builds only as many rows as fill the window. The others follow in small steps, so what is there shows and touches are heard in between.
- While the next answer is awaited, no further rows are built.
- A list that was scrolled and is gone back to has all its rows at once, as today.
- The rows, their order, the limit of 50 and the line with the number of further results stay as they are.

## Scope

In scope: the results below the search field, and the same results in the sheet, the card or the panel after the Search key.

## Non-goals

- The routes under a topo (`topo/viewer/TopoRoutes.tsx`). Measured as well: the longest list there is, 19 routes, costs about 110 ms.
- The look of the rows, and the cost of one row.
- The time of the search itself. A short text that matches thousands of routes takes several hundred milliseconds to read and sort before any row is built.
- The recent searches: at most eight rows.
- Feed and ascents.

## Options checked

| Option                                                                   | Verdict                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rows in steps, as `map/place/list/useBuildUp.ts` does for a place's rows | Taken. The list ends at 50 rows, so building only those near the visible part saves nothing that lasts. The first rows cost what as many cost today: about 15 on a phone, up to 23 on a tablet                                                                                                                                                     |
| FlashList 2.3, as in the place sheets                                    | Not needed for 50 rows. It would have to take over the scrolling, the space at the top and bottom and the jump to the top of `SearchCover`. In the panel, which is as high as its rows, it needs a height set from outside. In the sheet it would mix a second kind of row into `PlaceList`. It stays the choice for lists without a limit (#1332) |
| React Native's `FlatList` with `initialNumToRender`                      | The same work as FlashList in both places, for the same 50 rows                                                                                                                                                                                                                                                                                    |
| Expo UI's `List`                                                         | It scrolls by itself and draws native rows. The sheet's own list has to be the only one                                                                                                                                                                                                                                                            |
| Fewer results than 50                                                    | Changes what a person can find in the list                                                                                                                                                                                                                                                                                                         |

Guidelines: nothing that is seen changes in look, so there is no new deviation from Apple's or Material's pages on lists.

## What moves

| Change                                      | Motion                                                                                                          |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| A new answer replaces the rows              | None, as before: it follows the typing                                                                          |
| Further rows are built                      | None: they come below the part of the list that is in view                                                      |
| The line with the number of further results | None: it comes with the last rows, below them                                                                   |
| The scroll indicator                        | Gets shorter while rows are added, for about half a second. The system draws it only while the list is scrolled |
| The panel on a tablet, as high as its rows  | None by the steps: the first rows already fill it to its greatest height                                        |
| Reduced motion                              | The same, nothing here moves                                                                                    |

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map/search-results`: many results do not delay the first ones and do not hold up the typing.

## Impact

Native app only: `map/explore/results/`, the results in `map/place/body/PlacePage.tsx`, and the timer of `map/place/list/useBuildUp.ts`, which both now share. No entity module, web route, table, mutator, message or dependency changes, no URL, remote function or manifest id, and nothing an older build relies on. Tabs of the web app that are open during a deploy notice nothing.
