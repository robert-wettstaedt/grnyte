# Proposal

## Why

The native map does not show where the reader stands. At a crag that is the first thing a map is asked: which of these
blocks is the one in front of me, and which way do I walk. The web map has a locate button; the app has none.

## What Changes

- A location button on the native map, in the group at the bottom right with the layers button. A press asks for the
  location permission if it was never asked, moves the map to the reader and keeps it there until they move the map.
- The reader's position on the map: a dot, a circle as wide as the fix is uncertain, and a cone for the direction the
  phone points, from the compass. With an approximate location only the circle shows.
- The map never asks for the permission on its own. With the permission already granted it shows the position when it
  opens and does not move.
- A refusal the system no longer asks about leads to the app's page in the system settings. Location that is switched
  off or fails says so.
- `expo-location` and `react-native-compass-heading` as dependencies: a native change, so builds made before it get no
  update with it.

## Non-goals

- No location in the background and no "always" permission.
- The distance line of the guidebook screens (#1336) only gets the permission flow to build on.
- The web map is not touched.
- Android's system location button: it grants one fix per press, and the map shows a position that moves.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map/native-controls`: the location button, the reader's position on the map and what a refusal does.

## Impact

- `apps/native/src/map/location/` (new), `apps/native/src/map/markers/MarkerMap.tsx`, `apps/native/src/button/`,
  `apps/native/src/app/(tabs)/explore/index.tsx`, `apps/native/app.config.ts`, `apps/native/package.json`,
  `packages/shared/src/theme/icons.ts` and the message catalogue.
- The camera rules are the shared ones (`map/camera-ownership`), unchanged.
- No route, table, remote function, mutator or synced shape changes. Nothing here is client-breaking.
- A release that targets Android 17 needs the precise-location declaration in the Play Console.
