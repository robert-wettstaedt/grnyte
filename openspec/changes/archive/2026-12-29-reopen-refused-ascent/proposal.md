# Rules to open a form with a refused write

## Why

When the server refuses an ascent that was logged or edited offline, the native app keeps it and shows a notice, but the
person cannot correct it (#1543). Before the notice gets its Open button (#1803), the app needs the rules behind it: what
a form shows when it opens with the refused write, and what happens to the notice once it is saved again.

Nothing shows on screen yet. The behaviour is already specified in `sync/offline-edits` and `sync/offline-writes`, so no
spec changes.

## What Changes

- `packages/shared/src/forms/was.ts` takes `restoreFields` and the type `RefusedWrite` from the web app's
  `lib/components/forms/seed/was.ts`. The web forms of areas, blocks, routes and ascents import it from there and behave
  as before. It also gets `beforeWrites`, see the design.
- Native, for every form (`src/forms/refused/`): find a kept refusal by its id, turn a refused edit into what a form starts
  with, and clear the notice after the save, or queue again what waited on a refused create.
- `packages/shared/src/queue/queue.ts` gets `replaceRefusal`: what waited on one refusal moves under the next one.
- Native, for ascents (`src/ascents/form/device/refusedAscent.ts`): the values of both ascent forms from a refused write.
- `useEditForm` and `useConflicts` take refused values and conflicts to start with. The line above the fields then says
  "while you were offline", as on the web.

Tables read: `write_outcomes`, `ascents`. Mutators, through their existing queue entries: `ascents.create`,
`ascents.update`. No URL, remote function or schema changes.

## Non-goals

- The Open button, the route parameter and the ascent pages that use this, `AscentSteps` included (#1803, #1800).
- Lists such as a route's tags (`restoreList` stays in the web app), and the area, block and route forms.
- The web app's own gap when a refused edit is opened offline: a follow-up issue (see the design).
