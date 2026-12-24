# Proposal

## Why

On the native map a tapped marker disappears for about a third of a second before it returns with its selection ring,
and again when the place closes. The marker changes layers on a tap: the general layer drops it at once, and the
selected layer fades it in as a new symbol.

## What Changes

- The native map keeps a place's marker, or its dot, in the general marker layers while the place is open. The
  selected marker draws above it and covers it, so the marker is in view from the tap until the ring is there, and
  when the place closes.
- The layers that fade markers in and out with a new set of places draw the open place too, so a marker tapped
  while it fades in stays in view as well.
- No marker or dot layer changes its filter on a selection.

## Non-goals

- The open place's name and outline keep leaving their general layers.
- The web map is not touched.
- No change to which marker takes a tap, to the camera or to the place sheet.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `map/markers`: a marker stays in view while its selection changes.

## Impact

- `apps/native/src/map/markers/layers/pointLayers.tsx`, `apps/native/src/map/markers/MarkerLayers.tsx` and
  `apps/native/src/map/markers/layout/bands.ts`, with the tests in
  `apps/native/src/map/markers/layout/features.test.ts`.
- No route, table, remote function, mutator or synced shape changes. Nothing here is client-breaking.
