# Proposal

## Why

When an ascent opens, closes or is deleted on a route's page, "Grade opinions" slides to its new place, but the end of the
page ("Referenced by" and the "Created on ... by ..." line) jumps there in one frame. For about 0.35 seconds the line lies
over the parts that still move (#1824).

## What Changes

- The end of the page slides together with the parts above it, on routes with and without photos.
- It appears once the ascents, the grade votes and the photos above it have loaded, already in its final place. Today it may
  appear earlier and jump while the page loads.

## Non-goals

- The look, the texts and the order of the page.
- The motion of the ascents, the grade votes and the photos.
- A slide of the page while it loads.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/native-route-page`: a new requirement, that the parts of the page move together.

## Impact

- `apps/native/src/route/page/`: `media/RouteLists.tsx`, `media/RouteMedia.tsx` and `foot/RouteFoot.tsx`. No entity module, route,
  table, text or address changes, and nothing in `apps/web`.
- JavaScript only: no new native build is needed.
- Client-breaking: nothing.
