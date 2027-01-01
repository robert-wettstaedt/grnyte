# Proposal

## Why

On an Android phone the map answers a filter late. Measured in a release build with a region of about 2,800 places
(about 1,700 blocks with a location), the markers start to change 1.8 to 2.4 s after "Apply" and 1.4 to 1.5 s after "Reset",
and the map keeps working for about another second. Saving a place runs the same redraw (#1665).

## What Changes

- Only the markers in view hold the change up. Pictures of markers out of view follow, and those markers change at once
  instead of fading where nobody sees it.
- A step of a fade reaches only the map layers that fade. Today each step works every layer out again, and changes dozens of them on the native side although nothing in them fades.
- An area's outline is worked out again only when its blocks moved, came or went, or when it starts or stops holding other areas. A new name or count keeps it.
- The names are laid out while the map reads new pictures, a wait of 300 ms that is idle today.
- The look and the length of the fade stay as they are.

## Non-goals

- The sign that the map is busy (#1882).
- A change to the web map, to the shared rules for names and outlines, or to the save code.
- A map that stands still under a form: with the shorter redraw it follows as before.
- The time the first markers take after the app starts (#1896). It may get shorter, and is not measured here.

## Capabilities

### New Capabilities

- none.

### Modified Capabilities

- `map/native-controls`: "Markers fade when the map narrows" says what markers out of view do.

## Impact

`apps/native/src/map/markers/` and `camera/view.ts`. No entity module, route, table, URL, remote function or message
changes, and nothing is client-breaking. It ships over the air: no native code changes.
