# Save a block edit from shared code

## Why

The native app gets a form that edits a block (#1648). The code that saves such an edit runs on the web only. It moves
first, on its own, because it touches the server's write path and shows nothing on screen.

## What Changes

- `blockQueue` and the schemas it parses (`blockActionSchema`, `updateBlockSchema`) move to
  `packages/shared/src/entities/guidebook/block/`, in a `queue.ts` and a `schema.ts` as for the area. The other block
  schemas stay on the web and extend the shared one.
- `blocks.update` joins `sharedQueueable`, the writes both apps queue, and leaves the web's own list.
- `writePin`, which writes a block's pin on the device, moves to `pin.ts` beside them. Editing a block uses it, and so do
  adding a block and the pin picker, which stay on the web and import it. Passing it in would give one entry two shapes. It makes the new pin's id with
  PowerSync's SQL `uuid()` as the shared queue does, because React Native has no `crypto`.
- The coordinate fields the schema needs (`stringToNumberOptional`, `boundedDegrees`, `optionalCoordinate`) and `wasText`,
  which the area's schema and the web's block merge also define, move to `packages/shared/src/forms/fields.ts`.

Importers name the new place and nothing re-exports it. The stored intents keep their name and shape
(`queueable.contract.json`), so a device that holds one across the release sends it as before. The web app behaves as
before. It touches the tables `blocks` and `geolocations` through the existing mutator only, and nothing is client-breaking.

An edit whose `was` does not name `pin` leaves the pin alone, on the device and on the server. The native form relies on
that, and `queue.edits.server.test.ts` holds it.

## Non-goals

- The native page, its menu entry, and the note on the mutator that native builds call it. They come with the page.
- The location in the native form (#1655).
- The other block writes (add, move, merge, reorder, delete, the pin picker).
