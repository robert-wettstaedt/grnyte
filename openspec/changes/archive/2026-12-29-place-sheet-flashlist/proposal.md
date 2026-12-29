# The place sheets draw only the rows near the visible part

## Why

The sheet of an area, a sector or a block builds all its rows before the first one shows. On the Android phone a block with 41 routes therefore stands as an empty sheet for 0.6 to 0.8 s (#1786). A block with one route
shows no such pause. The owner does not accept that wait.

## What Changes

- The rows of a place come from FlashList 2.3, the list library picked in decision 29 of `add-native-app`. It is new in the app. It builds the rows in view first and then, in small steps, about forty on either side. The rest comes when the reader scrolls there.
- What stands above the rows (parent, distance, actions, coordinates, heading) becomes the head of that list. Search results, a place that is gone and a parking spot use the same list with a head and no rows, because
  Android's sheet drags only with the first list it finds.
- The rows look and move as before.

## Scope

In scope: the rows inside the sheet, the panel and the card of an area, a sector or a block.

## Non-goals

- The list of all routes of an area (#1332), and the search results in the sheet.
- "Belongs to" and "Referenced by" on a route's page. They stay plain views, as decision 29 says for short lists.
- The cost of one row. #1792 makes Android's icons cheaper.
- How soon the photos load.

## Options checked

| Option                                                                    | Verdict                                                                                                                                                                                     |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FlashList 2.3                                                             | Taken: decided for long lists (decision 29) and measured there against two others. JavaScript only, so no native code comes with it                                                         |
| Expo UI's `List`                                                          | No: it scrolls by itself and draws native rows, and the sheet's own list has to be the only one (#1732)                                                                                     |
| React Native's `FlatList`, as in the feed (`FeedList.tsx`)                | No: a block's list can be long, and decision 29 settles those on FlashList. It measured `SectionList`, which shares `FlatList`'s core, at 31% late frames with 2,000 route rows, against 1% |
| The plain list, with the first rows at once and the others a moment later | No: the others still cost one long pause, now right after the opening, and it grows with the number of rows                                                                                 |

Guidelines: nothing the reader sees changes, so there is no new deviation from Apple's or Material's pages on lists. Expo's documentation recommends a virtualized list for long content.

## What moves

| Change                                               | Motion                                                                                                              |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| A place opens, or is gone back to                    | None in the rows: they are there with the sheet or the page, which move as before                                   |
| A row comes into reach by scrolling                  | None: it is built out of view. A photo seen before is there at once, a new one fades in (`TopoThumbnail`, as built) |
| A row is added while the place is open               | It fades in, 150 ms after 120 ms, as before                                                                         |
| A row goes while the place is open                   | It fades out in 80 ms, as before                                                                                    |
| The rows around it, and on iOS the ground behind all | They slide to their new place in 0.4 s without a bounce, as before                                                  |
| The head grows or shrinks                            | The rows move with it at once, as before                                                                            |
| Another place opens in the same sheet on Android     | The rows change with the page, which comes in from the side as before. No row fades by itself                       |
| A row is pressed                                     | As before                                                                                                           |
| Reduced motion                                       | Rows come, go and move at once, as before                                                                           |

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/native-place-rows`: a long list does not delay the opening, and what stays the same while rows are built late.

## Impact

Native app only: `map/place/` and `ui/kind/` in `apps/native/src/`, and one dependency in `apps/native/package.json`. The app reads the same synced tables with the same queries. No entity module, web route, table, mutator or
message changes, no URL, remote function or manifest id changes, and nothing an older build relies on. Tabs of the web app that are open during a deploy notice nothing.
