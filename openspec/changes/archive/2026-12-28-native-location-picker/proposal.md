# Proposal

## Why

The native app's block form can set, move and remove a location only once there is a map to pick the spot on (#1655).
Areas and parking will need the same map later, so it is a component of its own. The block's form gets it next (#1727).

## What Changes

- `LocationPicker` (new, `apps/native/src/map/picker/`): the native map with the guidebook's places, which moves under a pin
  that stays in the middle. The spot is what the pin's tip points at. A hint says so until the reader first moves the map.
- Three ways to pick: move the map, tap a spot, or go to where one stands with the location button.
- `MarkerMap` (existing, the map of the Explore tab) gets the mode for it: a tap brings its spot to the middle instead of
  opening a place, the start can be given, and the layers button can be left out.

No screen uses `LocationPicker` in this change: it is seen in its stories. The Explore tab behaves as before.

Nothing here is client-breaking: no URL, remote function, mutator, synced table or native module changes. No entity module or
table is touched. No new copy: the hint is `parking_mapHint`, which the web app's picker uses.

## Non-goals

- The page with its bar, the field in the form, "rough guess", saving, removing, and the question about saving without a
  location (#1727). "Rough guess" is the switch for `estimated`, a location that is not exact.
- Typing coordinates, which the web app's form offers (open, after #1727).
- The pages behind the layers button and the credit: Explore opens sheets over its tab, and a form needs pages of its own
  (#1727). The picker shows the layers button only for a caller that has one, and always asks for the credit's.
- Areas and parking.
