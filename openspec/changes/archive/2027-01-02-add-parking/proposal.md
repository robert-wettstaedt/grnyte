# Proposal

## Why

A member with edit access can add a parking spot to a sector in the PWA, with a walking path from it. In the native
app the entry "Add parking" is in the sector's menu and only says that its screen is not built yet (#1999).

## What Changes

- "Add parking" in a sector's more menu opens a full-screen form with two pages: the spot picked on the map under a
  pin, as for a block, then the walking path drawn as points, with its length and walking time.
- The path is optional, as in the PWA. A point is added at the map's middle with a button, the last one is taken back
  with Undo, and Clear removes them all.
- It saves with the direct write `areas.addParking` (`useSignedIn().write`, `useServerSave`): online only, as the PWA
  sends it. "Saving", a refusal and "no connection" are told as #1992 built them.
- An area that is not a sector, one that is gone, and a reader without edit access get a notice in place of the form.
- The block form's map page is split: what picks a spot for any place moves to `map/picker/`, the block keeps its read.
- `add-parking` leaves `ui/gaps.ts`.

Nothing is client-breaking: no URL, remote export, mutator or synced table of the PWA changes. `areas.addParking` gets
its first native caller, recorded on the mutator with build 0.1.0.

## Non-goals

- Deleting a parking spot (#1557) and its Undo.
- Editing a parking spot: the PWA has no such write.
- Typed coordinates (#1731) and adding from a long press on the map (#1292).
- Drawing the walking paths on the native map: the app draws none today. That is #2034.
- Saving offline: the PWA does not queue this write either.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `guidebook/native-parking`: a parking spot can be added to a sector, with an optional walking path.

## Impact

- Routes: new `apps/native/src/app/areas/[id]/parking/edit/`, the PWA's path (index, path, layers, credits), registered in
  `start/AppStack.tsx`, `start/routes.ts` and `map/place/surface.ts`.
- Modules: new `apps/native/src/areas/parking/`; `map/picker/` gains the spot page and the path picker;
  `map/markers/MarkerMap.tsx` takes extra layers; `blocks/form/location/LocationMap.tsx` passes the block's area to the
  shared page; `map/place/body/usePlaceMenu.ts` opens the form.
- Write: the mutator `areas.addParking`, unchanged. Reads: the area from the device's synced `areas` table.
- Copy: new keys in `packages/shared/messages/en.json` and `de.json`.
- Docs: `.agents/skills/ux-research/findings.md` gains what was found on drawing a path on a map.
