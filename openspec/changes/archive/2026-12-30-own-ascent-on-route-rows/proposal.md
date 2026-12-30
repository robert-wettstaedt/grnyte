# Show on every route row how the reader did on it

## Why

The PWA shows on a route's row, with an icon, how the signed-in person did on that route. The native app's guidebook lists do
not (#1927). Its shared row marks can draw the icon, but only the card for the lists on a climber's profile hands them one.

## What Changes

- One live read answers how the reader did on each route, by route. It uses the shared rule `ascentStatusByRoute`, as the PWA
  does: a repeat outranks a flash, a flash a redpoint, and any send an attempt. It is the best result, not the last.
- Three lists use it: the routes of a block (`map/place/list/`), the search results (`map/explore/results/`) and the
  routes of a topo (`topo/viewer/`).
- The icon stands before the grade's badge, as `RouteMarks` already draws it. A route the reader never logged has no icon
  and no gap in its stead.
- A screen reader says it before the grade, in the words the app has: "Flashed", "Redpointed", "Repeated", "Tried".
- The icon fades in, out and over to another one when an ascent is logged, edited or deleted, offline too.

The search for further lists found none: the profile's card gets its climber's types from its caller, "Referenced by" has no
icon in the PWA either, and the PWA's other lists (an area's routes, similar routes, the topo editor) do not exist in the
native app yet. A row of the feed or of a logbook shows how the ascent it is about went, in both apps, and keeps that.

No new copy, URL, remote function or table, so nothing is client-breaking.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/native-place-rows`: a route's row in a block, among search results and on a topo shows how the reader did on
  it, and a screen reader says so.
- `topo/native-viewer`: what a screen reader says for a route's row, which now includes how the reader did.

## Non-goals

- "Referenced by" on a route's page.
- The mark for routes that are not uploaded yet (#1865), one shared row for all lists (#1528) and the topo row's
  buttons (#1892).
- New lists of routes (#1332) and the profile's sections (#1551). They can use the same read.

## Impact

`apps/native` only: the read in `ascents/`, the marks in `route/row/`, the three lists and the pages that hold them.
