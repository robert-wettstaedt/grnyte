# Native route data

## Why

The route page (#1333) reads a route with everything around it. This is the third of six pull requests for that page: the read and its rules,
without a screen.

## What Changes

- `apps/native/src/route/data/routePage.ts`: one query for a route with its block and where that is, tags, first ascents and the routes of its block, the
  row as the page takes it, and previous and next on the block.
- The rule which topo shows a route best (the one whose line has the most points) moves from the web app to
  `packages/shared/src/topo/best.ts` as `bestTopo`. The web's three pages that use it import it from there. It behaves as before.

It builds on the shared `ROUTES_BY_ID_SQL`, `orderRoutesByTopo` and `toSheetNav`. The topos come from the app's `blockToposQuery`, which
the topo viewer uses.

## Capabilities

### New Capabilities

- `guidebook/native-route-data`: what the app reads for a route's page.

### Modified Capabilities

None.

## Non-goals

- The screen, and what it shows while the route loads or when it is gone: the next pull request.
- The region's name beside the block: it comes with the page's header.
- Photos and videos, the ascents and what refers to the route: with the page's lower half. The saves come with `ActionRow`'s caller.

## Impact

`apps/native/src/route/data/`, `packages/shared/src/topo/`, and the import in three web pages. No table, mutator, URL or message changes.
