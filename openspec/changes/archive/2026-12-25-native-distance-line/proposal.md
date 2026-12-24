# Proposal

## Why

A place in the app's map sheet does not say how far away it is. The web app does, but it asks for the location as soon
as a page opens. The app asks only when the reader wants the distance (`add-native-app`, decision 35).

## What Changes

- A location line in a place's body, above its actions, for a place that has a position (a block, a parking spot):
  "350 m away", or "You're here" within 50 m.
- Never asked for the location: the line is a "Show distance" link, and a tap asks. Opening a place never asks.
- Refused, or approximate only: no line.
- A last position older than 10 minutes counts as none: the line offers "Show distance" again.
- A tap that finds no position yet shows "Locating…", and a message after 15 seconds without one.
- The line reads the position the map already reads (#1290). `haversineMetres` moves to the shared library and the
  web app's callers import it from there.

## Non-goals

- Areas and sectors, which have no position of their own in the sheet yet: with their screens (#1329).
- The pin states of a block (estimated, missing): with the block screen (#1330).
- The Distance sort of the routes list (#1332).
- No new permission, dependency or native change.

## Capabilities

### New Capabilities

- `guidebook/native-screens`: what the location line shows for each answer to the location permission. The rest of this
  capability is specified in `add-native-app`, whose requirement on location this change cuts down to the Distance sort.

### Modified Capabilities

None.

## Impact

- `apps/native/src/map/location/`, `apps/native/src/map/place/body/`, `apps/native/src/app/_layout.tsx`,
  `apps/native/src/app/(tabs)/explore/index.tsx`, `packages/shared/src/geo/`, `apps/web/src/lib/map/base/map.ts` and the web modules that import `haversineMetres`.
- No route, table, remote function, mutator or synced shape changes. Nothing here is client-breaking.
