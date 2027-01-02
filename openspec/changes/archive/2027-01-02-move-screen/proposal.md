# Move an area, a sector, a block or a route in the native app

## Why

The PWA lets a maintainer put an area, block or route under another parent, offline too and with an Undo. The native
app names "Move" only in its list of missing actions. Issue 1995 brings it to full parity for one place at a time.

## What Changes

- "Move" in the More menu of an area, a sector, a block and a route opens a page with the place picker. A tap opens a
  place; one button at the bottom names the opened place and moves there, or a text in its room says what to do first.
- A row that cannot be picked says why, a sector while an area is moved included: "A sector can't hold areas".
- A route drawn on its old block's photos asks first, with the number of lines that go.
- The move is queued on the device, shows at once and offers Undo.
- "Open" on the notice of a refused move, and of a refused merge, leads to the place itself.
- What an Undo of a queued write reads, and how a move goes back, moves from `apps/web` to `packages/shared`, for both apps.
- The temporary picker page behind the debug page is deleted.

Nothing is client-breaking: no URL, remote export, mutator, args shape, synced column or `manifest.id` changes.

## Non-goals

- Moving several at once: issue 2009. Merging: issue 2002, which reuses "Open" and the read of a block's routes.
- The PWA's own text for the sector row: issue 2075, which uses the key added here.
- Reading out which level has opened: issue 2054.

## Capabilities

### New Capabilities

- `guidebook/native-move`: the native page that moves one place, its states, and the way from a refused move or merge.

### Modified Capabilities

- `interface/native-toasts`: an Undo may also end at a time its caller sets where the toast would cover the next step,
  not only where the server stops accepting it. It changes with the answer on the Undo's time (design, "Answers of
  the owner").

- `guidebook/moves`: says what both apps do with an Undo after the server removed lines (the PWA's queued move already
  does), and that the native app gives every row it rules out a reason.

## Impact

- `apps/native/src/move/` (new) with three routes in `src/app/(modals)/`; `map/place/`, `route/page/RouteActions.tsx`
  and `ui/gaps.ts` open it; `ui/refusals/{refusedPlace.ts,refusals.tsx}`, `sync/start.ts`, `picker/PlacePicker.tsx`; `src/temp/picker/` and its route are deleted.
- `packages/shared/src/entities/device/`: `undo.ts` from the web's `sync/powersync/queue/undo.ts`, and `moveBack.ts` from
  the web's `merge/move/moves.ts`, which then import them.
- `packages/shared/messages/`: one new key, `moves_reasonSector`.
- Writes: `areas.move`, `blocks.move`, `routes.move`, all in the native queue already. No schema, route or stream change.
