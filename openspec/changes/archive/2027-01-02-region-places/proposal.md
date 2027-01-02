# Read a region's places for the picker, and share the topo line fingerprint

## Why

The native screens that move a place (issue 1995) and merge two places (issue 2002) both need two things the app does
not have: the areas and blocks of one region with what each lies in, as the rows of the place picker, and the proof
of which topo lines a move or merge of a route removes, which only the PWA can build. Building them once, before
either screen, keeps the two from writing them twice.

## What Changes

- The hash helpers (`fingerprint`, `orderFingerprint`, `orderChanged`) and what is built on them for a route's topo
  lines (`offBlockLinesFingerprint`, `moveTopoLines`, `mergeTopoLines`) move from `apps/web` to `packages/shared`. The
  PWA and the server import them from there. What they answer does not change.
- The native app gets a live read of one region's areas and blocks: for each its number, uuid, kind, stored and shown
  name, parent and the areas above it, rows made offline included. Beside it: the rows of one level, and the
  rows whose name matches a search.
- The temporary picker page behind the debug page shows the reader's own guidebook through this read, in place of
  fixed rows. The move screen deletes that page (issue 1995).

Nothing is client-breaking: no URL, remote export, mutator, args shape, synced column or `manifest.id` changes.

## Non-goals

- The move screen, its rules on what may go where, its save and its Undo: issue 1995. The PWA offers no Undo after a
  merge, so nothing here is shared for it.
- The merge screen, and reading routes for it: issue 2002.
- `blockGeolocationFingerprint`, which only the server uses.
- New texts.

## Capabilities

### New Capabilities

- `guidebook/native-region-places`: what the native app answers for the places of one region.

### Modified Capabilities

None. `guidebook/moves` and `guidebook/merges` keep their requirements on topo lines word for word.

## Impact

- `packages/shared/src/entities/device/`: new `fingerprint.ts` and `offBlockLines.ts`, with one test, `offBlockLines.test.ts`.
- `apps/web/src/lib/components/forms/seed/fingerprint.ts`, `apps/web/src/lib/entities/guidebook/topo/editor/fingerprint.ts`
  and `apps/web/src/lib/entities/guidebook/route/model/offBlockLines.ts` are deleted; their importers and `apps/web/.claude/rules/form-seeding.md`
  point at shared.
- `apps/native/src/picker/region/` (new), `apps/native/src/temp/picker/PickerDemo.tsx`, `apps/native/AGENTS.md`.
- Tables read on the device: `areas`, `blocks`, and `routes`, `topos`, `topo_routes` as before. No table, route or
  stream changes.
