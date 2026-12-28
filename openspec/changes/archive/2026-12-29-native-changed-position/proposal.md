# Show a changed position in "Show changes"

## Why

"Show changes" in the app's feed leaves out a changed position. An edit that changed nothing else has no "Show changes" at all, while the web shows the old and the new pin on a small map.

## What Changes

- The sheet lists a changed position of a block and of a parking spot: the label, beside it what happened ("Moved 38 m", "Location set", "Approximate location confirmed", "Location removed", "Location updated"), with "Approximate" where the new position is a rough guess.
- Below it, over the whole width of the row, a still map: the place's own marker where it is now, a dashed outline where it was, and a dashed line between both.
- An old entry without coordinates shows its words only, without a map.
- An edit that changed only a position now has the "Show changes" row.
- A parking spot that was added says "Location set" and has its map, in the app and on the web. Today the web says "Location updated" without a map there, because the shared rule does not read the coordinates of an added spot.
- A screen reader reads the row as one sentence: "Location: Moved 38 m, Approximate".

## Non-goals

- Topos: #1749. They stay out of the list until then.
- The approach paths to a parking spot. The web draws them; the app's feed does not read them, and the app draws them on no map yet.
- A map that moves, or a press on it.
- The web's look, except for the sentence and the map of an added parking spot, and the look of a new block's map in the feed.

## Capabilities

None: the feed has no spec, and earlier feed changes did the same (`skip_specs`).

## Impact

- `apps/native/src/feed/change/`: a new folder `location/`, and `changed.ts`, `values.ts`, `ChangeRow.tsx`.
- `apps/native/src/feed/place/map/`: what `BlockMap` and the new map share moves to `StillMap.tsx`, with a frame that fits several points.
- `apps/native/src/map/markers/images/images.ts`: the parking marker is exported.
- `packages/shared/src/entities/feed/event/card/line.ts`: an added parking spot brings its coordinates, as a removed one does. The web's snapshot of that case changes with it.
- `packages/shared/src/entities/feed/event/change/change.ts`: a parking spot's map gets only the paths that start at the spot, now that an added one has a map.
- No new message, and no change to the server, the sync, the queue, a URL or a remote function. Nothing is client-breaking.
