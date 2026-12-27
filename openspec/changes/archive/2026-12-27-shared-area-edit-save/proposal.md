# Save an area edit from shared code

## Why

The native app gets a form that edits an area (#1647). The code that saves such an edit runs on the web only. It moves first, on its
own, because it touches the server's write path and shows nothing on screen.

## What Changes

- `areaQueue` and the schemas it parses (`areaActionSchema`, `updateAreaSchema`) move to `packages/shared/src/entities/guidebook/area/`,
  in a `queue.ts` and a `schema.ts` as for the ascent. `createAreaSchema` stays on the web and extends the shared one.
- `areas.update` joins `sharedQueueable`, the writes both apps queue, and leaves the web's own list.
- `wasOf` moves to `packages/shared/src/forms/was.ts`, and `changed`, which it compares with, to
  `packages/shared/src/entities/feed/event/changed.ts`. `fieldEdit` and the restore helpers stay on the web: only the server and web
  forms use them.

Importers name the new place and nothing re-exports it. The stored intents keep their name and shape (`queueable.contract.json`), so a
device that holds one across the release sends it as before. The web app behaves as before.

## Non-goals

- The native form, the parts it shares with the ascent form, and the note on the mutator that native builds call it. Each comes with its own change.
