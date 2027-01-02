# Move several areas, blocks or routes at once in the native app

## Why

The PWA lets a maintainer tick several rows of a place's list and move them to one destination, offline too and with an
Undo. The native app moves one place at a time (issue 1995) and names "select-move" in its list of missing actions.
Issue 2009 brings the select mode and the move of a selection.

## What Changes

- The heading above the rows of an open area, sector or block gets "Select" at its end, for a person who may edit the
  place. While it is on it reads "Done", every row has a mark and a tap ticks the row instead of opening it.
- The bottom of the list holds, while selecting, what the move page holds there: a text that says to select what
  moves, then a button "Move 3 to…" that opens the move page of issue 1995 for the ticked rows.
- The move page, its rules, its question about lines on photos and its save take several places of one list.
- The move is queued on the device, shows at once and offers one Undo for all of them. Select mode ends with it.
- `select-move` leaves `ui/gaps.ts`.

Nothing is client-breaking: no URL shape, remote export, mutator, args shape, synced column or `manifest.id` changes.
The three move mutators already take a list of ids.

## Non-goals

- Any other action on a selection: the PWA has none.
- Selecting across two lists, or in a list that is not a place's own rows (search results, the profile).
- Changes to the PWA.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/native-move`: adds the select mode of a place's list, the button that moves the selection, and the move
  page for several places.

## Impact

- `apps/native/src/select/` (new): the selection's rules, its hook, the word at the heading's end and the mark of a row.
- `apps/native/src/map/place/`: `places.tsx` holds the selection, `body/PlacePage.tsx` and
  `list/{inside.tsx,PlaceList.tsx}` show it, `PlaceStack.android.tsx` ends it on back.
- `apps/native/src/ui/kind/{CardRow.tsx,LinkRow.tsx}` and `route/row/routeLink`: a row that can be ticked.
- `apps/native/src/move/`: `rules.ts`, `device/{moving.ts,save.ts}`, `useMove.ts` and `MoveScreen.tsx` take a list of ids.
  The routes `app/(modals)/{areas,blocks,routes}/[id]/move.tsx` stay: `id` may name several, separated by commas.
- `packages/shared/messages/`: three new keys, `moves_selectFirst`, `moves_selectAll` and `moves_selectNone`. `moves_select`, `moves_moveSelected`,
  `moves_titleMany` and `common_done` are there.
- Reads: `areas`, `blocks`, `routes`, `topos`, `topo_routes`, all synced. Writes: `areas.move`, `blocks.move`,
  `routes.move` through the native queue, as today. No schema, route or stream change.
