## Context

`editSession.seed(values)` (`apps/web/src/lib/components/forms/seed/gate/editSession.svelte.ts`) keeps what a form
loaded and answers the refused writes, which each form lays on those values. `editSession.save` sends the kept values as
the basis of `was`. All four edit forms go through it. `restored`
(`apps/native/src/forms/refused/restored.ts`) solves the same problem in the native app.

## Goals / Non-Goals

**Goals:** a refused edit saved before the server's copy arrives is sent. **Non-goals:** see the proposal.

## Decisions

**D1: fix it in `editSession.seed`.** While the row is `pending`, the kept values are the loaded ones with the refused
writes taken back: `beforeWrites` for single values, `restoreList` over `undone` for lists. The forms keep laying the
writes on the device's own values, so what they show is the same as before. Taking it back in each form was rejected:
four copies of one rule.

A list takes back only the edit's own additions and removals, so entries others added since stay in the basis.

A row that is not `pending` keeps its loaded values as the basis, as the spec asks ("Saving a restored edit").

**D2: a form names its lists and can read the writes first.** `seed(values, { lists, read })`: `lists` has the shape of
`Lists` in `packages/shared/src/forms/takeOver.ts`; the route form passes its tags and first ascensionists. `read` turns
the stored writes into the form's own fields; only the block form needs it.

**D3: a block's pin is one value.** A refused edit stores its pin as `lat`, `long` and `estimated`, a pin move as
numbers without `estimated`. `read` turns both into `pin`, and `was.pin` where the write changed it. It replaces the
parsing in `BlockEditor.restore`. Every pin is built as `estimated, lat, long` with numbers, because `differs` compares
objects by their JSON. A move keeps the rough-guess flag: it takes the one of the last pin edit before it, or without
one the flag the first pin edit replaced, else the device's. An edit that changed no pin is skipped.

`BlockForm` gets the kept pin as its `initialLocation` and `initialEstimated`. With `restoredPin` set, the location
shown comes from it alone. The flag shown does not: a removed pin (`null`) falls back to `initialEstimated`. So with
`restoredPin` set, the flag comes from it alone too, and is off without a pin.

**D4: conflicts stay as they are.** While the row is `pending`, `createConflicts` has no device values, so `basis`
answers the kept values: now the ones before the refused edit. The server checks them and refuses again if they moved.

**D5: a row that only frames a form does not seed it again.** `BlockForm` seeds its pin on the gate's key, because the
gate's seed sets the pin a save replaces. That key also held the block's area, so a block moved by another member while
its form is open would lose the unsaved changes. A wait marked `frames` stays out of the key: the area of a block, the
block of a route, the route and block of an ascent.

Reads are synced streams and writes the existing mutators. No schema change and no backfill.

**Look:** nothing visible changes.

## Risks / Trade-offs

- The server may refuse the edit a second time, because its value is not the one the edit replaced. That shows a
  conflict, instead of losing the edit.
- A newer queued edit of the same field shows its own value on the device, which differs from the refused one:
  `beforeWrites` leaves it as the basis.
