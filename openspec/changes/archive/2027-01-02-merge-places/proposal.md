# Proposal

## Why

A region's maintainers can fold a duplicate area, block or route into the one that stays on the web, but the native
app's More menu answers "Merge into…" with "not built yet". Full parity with the PWA includes it, offline too.

## What Changes

- "Merge into…" in the More menu of an area, a sector, a block and a route opens a form in the app's modal stack with up
  to three pages, as the PWA's steps: pick the one that stays, choose between values that differ (left out when none
  does), and a last page that says what moves over and merges.
- It saves through the device's queue (`areas.merge`, `blocks.merge`, `routes.merge`), so it works offline and shows at
  once. A refusal shows on the open form, and later as a notice that leads to the source.
- After the merge the person is on the survivor's page.
- `merge` leaves `apps/native/src/ui/gaps.ts`.
- No Undo: `guidebook/merges` says that a merge cannot be undone, the PWA offers none, and the server refuses to restore a
  merged row. The issue's line "Undo, as in the PWA" rests on a wrong reading.

The merge rules and counts come from `packages/shared` (#2077, a pull request of its own that lands first).

## Non-goals

- Undo of a merge, in either app.
- Any change to the server's merge, its rules, or the queue entries.
- What Open does on the notice of a refused merge or move: #1995 builds it for both.
- Duplicate suggestions (`guidebook/duplicate-suggestions`).
- Moving a place (#1995), and the picker's temporary page, which that change deletes.
- The reason for a greyed-out row in the PWA (#2075).

## Capabilities

### New Capabilities

- `guidebook/native-merge`: how the native app lets a person merge two areas, blocks or routes.

### Modified Capabilities

- `guidebook/merges`: how long values are read is said for the web app only. `guidebook/native-merge` says it for the
  native app.

## Impact

- Entity modules: none changed; `entities/guidebook/merge` of `packages/shared` (#2077) is read.
- Native: new `apps/native/src/merge/` and three modal routes `/<areas|blocks|routes>/[id]/merge`; the menus in
  `map/place/body/usePlaceMenu.ts` and `route/page/RouteActions.tsx`.
- Tables: reads on the device only (`regions`, `areas`, `blocks`, `routes`, `geolocations`, `ascents`, `files`,
  `topos`, `topo_routes`), all synced. Writes through the three queued mutators. No schema change.
- Nothing is client-breaking: no URL, remote export, mutator or `manifest.id` changes. No new dependency.
- Builds on #2077 (shared merge rules) and on what is in `develop` since #2076 (`useRegionPlaces`, `mergeTopoLines`).
  #1995 is built beside it and touches the same lines in the two menus, `surface.ts`, `turn.ts`, their tests,
  `gaps.ts`, `links.test.ts`, `stories.test.ts`, `AGENTS.md`, the messages and the mutators' comments:
  the later of the two to merge keeps both entries. Open on a refused merge works once it is in.
