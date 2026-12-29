# Read, save and delete an ascent on the device

## Why

The native app can log an ascent but not correct or delete it (#1543). The code that reads one for a form, saves an edit
and deletes one comes first, on its own, because the edit page (#1800), the delete button (#1801) and the way back from a
refusal (#1802) all build on it. Nothing shows on screen yet, so no spec changes; those come with the pages.

## What Changes

All of it is new code in `apps/native/src/ascents/`, on the tables `ascents` and `routes` and through the existing
mutators `ascents.update` and `ascents.delete`, whose queue entries both apps already share.

- `form/device/editedAscent.ts`: `readEditedAscent` reads one ascent by its number or uuid, as `readEditedRoute` does. It
  answers `undefined` while `awaitsServer` says that the server's copy is on its way, and `null` when there is none.
- `form/device/saveAscent.ts`: `replaced` says what an edit replaces, with the shared `wasOf`, and `saveAscent` sends it
  through `saveQueued`. It sends the changed fields only, beside the date, the type and the route, which the schema always asks
  for. A stored value the schema would not take, such as a rating of 0, therefore never stops an edit of another field.
- `deleteAscent.ts`: queues the delete of an ascent named by its uuid, which stays the same when the ascent uploads while
  the question is open. One that is already gone queues nothing: what was asked for is true.

The values go by the server's field names (`dateTime`, `gradeFk`, `notes`, `rating`, `type`), because a conflict names its
field that way and `useConflicts` looks it up there. Nothing is `null`, not `undefined`, which `useConflicts` reads as "not
known yet". Temperature and humidity are not among the values, so an edit never names them and they stay as they are.

The web app is not touched: what both apps need, `wasOf`, is shared already. Nothing is client-breaking.

## Non-goals

- Any screen, button, text or message.
- The form for a new ascent, whose values keep their own shape until the edit page shares its fields (#1800).
- Opening a refused write (#1802, #1803), temperature and humidity (#1542), photos and videos (#1635).
- An Undo of a delete, which the web app does not have either.
