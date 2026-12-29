# Design

## Context

`readRefusals` (`packages/shared/src/queue/refusals.ts`) answers every kept refusal with its `id`, the mutator's `name`,
its newest `args`, all `writes` of a refused group of edits (oldest first) and its `conflicts`. A refused create has
`dependents` instead: the number of later writes that wait on it.

Native saves go through `saveQueued` (`apps/native/src/forms/actions/saveQueued.ts`). It asks the form `isOpen()` only
after a refusal. While the form is open it forgets that new refusal, because the form shows it; once the form is closed
it leaves it for the notice.

`useEditForm` holds only the changes a person made on top of `seed`, the row the form opened with. A save sends each
changed field with the seed's value as `was`, and the server refuses a field whose stored value is neither.

## Decisions

### 1. What an edit form starts with

Three parts, answered by `restored` in `src/forms/refused/restored.ts`:

- `seed`: what the save replaces, the row as it is on the device.
- `values`: `seed` with each field a refused write changed taking its value, newest last (`restoreFields`).
- `choices`: a `Choice` for each conflict, Mine selected. `theirs` is the row's value, because the server's copy is there.

`useEditForm` gets `values` and `choices` as the option `refused`, which may arrive after the first render, as the row
does. The changes the person makes lie on top of `values`. `useConflicts` holds its own choices only once one was pressed,
typed over, added, or got the other version from the device; until then it reads the option. Neither is copied into state, so a late arrival is not missed. The
form must not show its fields before the row and the refusal are both read, which #1803 has to keep to.

### 2. A row that still holds the refused value

After a refusal the row keeps the refused value, marked `pending`, until the server's copy replaces it. Online, forms wait
for that copy (`awaitsServer`). Offline they open. The refused value then equals the row's, so `was` would come out empty:
the save would send nothing, say "Saved" and clear the notice, and the edit would be lost.

So on a `pending` row the refused values are taken back first, field by field: where the row still shows the newest refused
value, `beforeWrites` gives the value that the oldest write naming the field replaced. A field that shows anything else was
synced or changed since and keeps the row's value. That is the `seed`, and the save sends the edit again. If someone else
changed the field, the server refuses it once more and the form shows both versions. `awaitsServer` is not the test for
this: it answers no as soon as another write of the row is queued, and the row can hold the refused value then too.

A choice of a field that was taken back has no `theirs` yet; `arrived` adds it when the copy comes. `was` of a choice is
always the `seed`'s value, because `arrived`, `seedPast` and `asked` compare with it.

`beforeWrites` goes into the shared package because the web app has the same gap. Read in the code, not reproduced: its
`serverWait` also lets a form open offline and `ascentEditWas` compares with the row. Issue 1802 says the web app stays
as it is, so that is a follow-up.

### 3. When the notice goes

`saveAgain` in `src/forms/refused/keptRefusal.ts` wraps a form's save:

| The save                                                      | The old notice                                   |
| ------------------------------------------------------------- | ------------------------------------------------ |
| was applied, waits on the device, or had nothing left to send | goes                                             |
| was refused and the form is open                              | stays: the form can still be left without saving |
| was refused after the form closed                             | gives way to the notice of the new refusal       |
| was never queued, because the route or ascent is gone         | stays                                            |

For an edit "goes" and "gives way" are `settle`, which also forgets the edits refused with it: the new edit holds them all. One refused under the notice while the form was open is not among them, so `settle` takes the writes the form showed, and that one gets a notice of its own. For a create it is `requeueGroup`, which
queues what waited on it again, behind the create, and then settles. Both exist.

A create refused after its form closed must not queue what waited on it: the create is out of the queue, and the server
would refuse each of those writes as not found, one notice each. They move under the new refusal instead (or under the one it was refused with), with the new
`replaceRefusal` in `packages/shared/src/queue/queue.ts`. It needs the id of the new write, so `onStored` passes it on.

`saveAgain` uses the answer `isOpen()` gave to `saveQueued`. Asked a second time, a form that closed in between would lose
both refusals.

Should the last step fail, the save itself is stored: the error is logged and the form reports the save.

Known limit, as in the web app: the notice goes only after the answer, up to 10 seconds after the save is stored. If the
app is closed in between, the old notice is still there. Saved again unchanged it makes no second ascent and changes
nothing. A different correction made from that old notice is dropped for a create, which the server has already, and for an
edit the older values win over the first correction.

### 4. A refused create

`refusedAscent` answers the uuid and the form's values. Saved under the same uuid it stays one ascent, on the device
(`ascentQueue.apply` replaces the row) and on the server.

### 5. Stored args are texts

`saveAscent` and `logAscent` queue grade and rating as text and leave out what is empty. The form holds numbers and `null`.
`refusedAscent.ts` turns each write back before `restoreFields`, so that "grade removed" comes back as no grade.

## Risks

- The reads are of the device database, `write_outcomes` (local only) and the synced `ascents`. There are no server reads.
- `useEditForm` serves the area, block and route forms too. Without `refused` nothing changes for them.
- `useEditForm` has no test runner. Its rules are in `restored` and `choices.ts`, which have tests. What it adds itself is
  first seen on a device with #1803.
