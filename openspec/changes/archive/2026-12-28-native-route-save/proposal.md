# Save a route edit from shared code

## Why

The native app gets a form that edits a route (#1651). The code that saves such an edit runs on the web only. It moves
first, on its own, because it touches the server's write path and shows nothing on screen. The page follows in an issue
of its own, after the fields for tags (#1649) and climbers (#1650).

## What Changes

- `routeQueue` and the schemas it parses (`routeActionSchema`, `updateRouteSchema`) move to
  `packages/shared/src/entities/guidebook/route/`, in a `queue.ts` and a `schema.ts` as for the area and the block. The
  other route schemas stay on the web and extend the shared one.
- `routes.update` joins `sharedQueueable`, the writes both apps queue, and leaves the web's own list.
- `applyTags` and `applyClimbers`, which write a route's lists on the device, move to `tags.ts` and `climbers.ts` beside
  them. Adding a route stays on the web and imports them. `climberKey`, the rule by which climbers match, moves along.
  New device rows get their id from PowerSync's SQL `uuid()`, as in the rest of the shared queue, instead of `crypto`.
- `routeEditWas`, which says what a save replaces, moves to `was.ts` there. The general `wasOf` is wrong for a list: it
  compares tags in their order, and any two lists of one climber read as equal, so a swapped climber would not be saved.
  `routeEditWas` compares both lists as sets, climbers by name with case ignored, as the server matches them.
- `wasScalar`, defined in the route's and the ascent's schemas, moves to `packages/shared/src/forms/fields.ts`.

Importers name the new place and nothing re-exports it. The stored intents keep their name and shape
(`queueable.contract.json`), so a device that holds one across the release sends it as before. The web app behaves as
before. It touches the tables `routes`, `routes_to_tags`, `first_ascensionists` and `routes_to_first_ascensionists`
through the existing mutator only, and nothing is client-breaking.

A tag or climber that someone else added meanwhile survives a save, on the device and on the server.

## Non-goals

- The native page, its fields, its menu entry, and the note on the mutator that native builds call it.
- The other route writes (add, move, merge, delete, restore).
- Restoring a refused edit into the form (`routeRestore`), which stays on the web.
