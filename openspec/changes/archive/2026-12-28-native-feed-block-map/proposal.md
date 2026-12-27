# A small map for a new block in the feed

## Why

The entry for a new block says its name and area (#1579), but not where it stands. The owner chose the look with a small map (sketch B), as the web app has it.

## What Changes

- An entry about one new block that has a position shows a still picture of the map above the block's row, with the block's marker in the middle and the map's credit in the corner.
- The map belongs to the row: a tap on it opens the block on the map tab, as a tap on the row does.
- Until the picture is there, and without a network, its place shows the map's empty ground with the marker. Nothing moves when the picture arrives.

## Non-goals

- Maps for moved pins, parking, approach paths, areas and routes, and one map per block in an entry about several.
- A map one can move in the feed, and a link from the small map's credit. The credits page is one tap away on the map tab.
- Keeping pictures on the phone. After a restart without a network the ground may show until the phone is online again: MapLibre keeps the tiles, but asks for expired ones again, and a picture fails with its first tile.

## Capabilities

### New Capabilities

None: `skip_specs`, like the other pages of the native app.

### Modified Capabilities

None.

## Impact

- App only: `apps/native/src/feed/place/`, one more field in `feed/data/event.ts`, and three small parts of `apps/native/src/map/` that the feed now shares with the map.
- The feed's local statement already returns the position, so no statement, message, URL, mutator or synced table changes. No native build: MapLibre is in the app.
- Requests to the tile server for the two to six tiles of a picture, with the app's own name on them, as on the map tab. MapLibre's cache answers for tiles seen before; on iOS the server is asked whether they are still current.
