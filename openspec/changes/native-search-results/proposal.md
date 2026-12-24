# A result list for the app's map search

## Why

The search field on the app's map only narrows the markers. Whoever types a name has to find the marker that is left. The
web app lists what it found. #1289 left this list to #1462, and `map/marker-search` already requires that results ignore
the route filter, which no app screen can meet yet.

## What Changes

- Focusing the field on a phone opens a list over the map, below the field. Empty, it holds the recent searches. With text,
  it holds the areas, blocks and routes that match, best first, updated while typing.
- The keyboard's Search key closes the keyboard and puts the same list into the place sheet at half height, with the narrowed
  map above it. If no match is in view, the map moves to the best match and those near it.
- A row opens its place in the same surface. Back, and Close, return to the list as it was left. Close on the list ends the
  search.
- Sideways and on tablets the list uses the place's card and panel. On a tablet it is there while typing, beside the map.
- The field on Android gets a back arrow in place of its search icon while the list is open.

One list does what the web's suggestions and its results page do.

## Non-goals

- People in the list: the app has no page for another person yet (#1315). Recorded as `[later]`.
- A route's own page (#1333). Until it exists a route row says "Not built yet."
- "Recently viewed" and "Newly added" in the empty list.
- Categories, a scope bar, "search this area", distance in a row (#1336).
- Any visible change to the web app.

## Capabilities

### New Capabilities

- `map/search-results`: what the app's search lists, in what order, where the list shows and how one leaves it.

### Modified Capabilities

- `map/marker-search`: the results requirement names the app's list beside the web's two.
- `map/native-controls`: the search row also stays while the search list is open.
- `map/camera-ownership`: the matches of a submitted search may own the camera, and submitting it is an act that takes it.

`navigation/map-sheet` still lives in `add-native-app`. Its "Close returns to the bare map" changes there (task 2.5), once
#1272 is merged.

## Impact

- `apps/native`: `map/explore/results/` (new), `map/explore/search/`, `map/place/`, the Explore screen.
- `packages/shared`: `score.ts` moves here from the web's search page; one device-only table in `localTables.ts`; new messages
  in `en.json` and `de.json`.
- No server table, migration, remote function, mutator or route changes, so open web tabs notice nothing. The web app gets
  the new table empty and unused.
- No native build is needed by the plan. Task 2.7 can prove that wrong.
- Blocked by #1272 and #1291: the list lives in their sheet.
