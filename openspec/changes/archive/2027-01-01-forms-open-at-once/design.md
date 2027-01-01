# Design

## Context

- `forms/row/serverCopy.ts` `awaitsServer` makes a form wait when the device is online, the row is `pending` and no
  queued write names it. `pending` is set by every local edit and cleared only by the server's copy of the row, so the
  rule cannot tell an accepted save from a refused one.
- The uploader (`packages/shared/src/queue/queue.ts`) marks refused names in `queued_rows`, but empties that table as
  soon as nothing is queued. PowerSync brings no server copy while anything is queued, so the markers are always gone
  when the wait matters.
- `write_outcomes` keeps a refusal only until a form read it or the person dismissed it, which can be before the copy.
- `useEditForm` takes a `seed` of values. Until the row is read the forms pass invented ones (`NOTHING` in
  `RouteSteps`, `EMPTY` in `AscentEditSteps`, empty strings in `EditSteps`).

Reads here are synced streams on the device, writes are the existing queued mutators. No remote function is involved.

## Goals / Non-Goals

**Goals:** no wait after an accepted save; the same protection after a refused one, also across a restart; forms that
cannot mistake "not read yet" for "empty".

**Non-Goals:** a new look for a waiting form; the web app's forms; faster sync.

## Decisions

### D1. Remember refusals in a device table, `refused_rows`

A new local-only table with the row's name as `id` and `created_at`, in the spelling `queuedSubjects` gives
(`routes:12` or `ascents:<uuid>` for an edit, the bare uuid for a create, a place key without its `:place`). `end()`
writes it in the transaction that stores the refusal. It takes the names from the refused intent's own hooks, as
`queuedSubjects` does, because an intent refused unsent reaches `end()` without rows. `awaitsServer` waits only when a
name of the row is in it, through the existing `namesRow`. It reads the queue first and the refusals after it: the
other way round, a refusal stored between the two reads would be missed. A row with a write still queued opens, also
when an earlier one was refused, as today.

Alternatives: keeping `queued_rows` until the copy arrives (the uploader reads those markers as rules for later writes,
so a later edit would be refused); writing a flag to the synced row (each write to a synced table is an upload);
comparing times with `lastSyncedAt` (whole seconds, and it says nothing about what the checkpoint held); reading
`write_outcomes` (dismissed refusals are gone).

### D2. A name leaves the table when its row is edited on top of the server's copy

`writeEdit`, which every native edit and pin goes through, deletes the row's names when the row is not `pending` before
the write: the server's copy has arrived since. It gets one of the row's two ids and looks up the other, because the
names use both. While the row is `pending` the names stay, so an accepted edit behind a refused one still waits.
`enqueue` of a write that `creates` a row deletes every spelling of that uuid, because the row is written anew.

A name that stays too long makes a form wait as it does today, never the other way round. Nothing clears names by age.
The web app's moves and merges set `pending` themselves and clear nothing; the web app never reads the table.

Rows refused by a build from before this change have no name in the table. Their forms open with the refused values if
the update is installed between the refusal and the sync. The next save is still checked by the server and ends as a
conflict, so nothing is overwritten.

### D3. The device's values are safe as a start

The form sends what it replaces, and the server compares it with what is stored, so the device has to hold what the
server stored. Both run the same zod schemas. The server's compare ignores outer blanks and treats an empty text and
none alike, applies tags and first ascensionists as differences, and compares a location at seven decimals, which the
device stores too. Two halves of tests hold this together, per kind of value (a name with outer blanks, an emptied
description, grade, rating, tags, first ascensionists, year, location, and an ascent's date, type, notes and weather):

- native: queue a save, read the row with the form's real read, change the **same** field again. What the second save
  replaces has to be what the server stores after the first one: the trimmed name, an empty text for an emptied one, the
  linked climber's own name;
- server: save, then save the same field again with exactly that as `was`: accepted.

Where a test finds a difference that the server refuses, the device's write is changed to store what the server stores.

### D4. A form without its row has no values

`useEditForm` takes `seed: Values | undefined` and answers `values: Values | undefined`, and the contexts tie `values`
to `state`: there are values exactly when it is `ready`. `NOTHING` and the empty strings in `EditSteps` go. `EMPTY`
stays for a new ascent, where the fields really are empty.

The first pages answer `EditNotice` until then, as today. The later pages (description, notes, tags, first
ascensionists, the block's map) cannot be reached before: only the first page opens them, and a link to one is cut back
to the first page (`src/app/+native-intent.ts`). They draw nothing without values, which the type asks for, and no
behaviour is built for it.

The app has no component test runner. The test for this draws the real `RouteSteps`, `EditSteps` (area and block),
`AscentEditSteps`, `AscentSteps` and `BlockMove` in jsdom, as `useEditForm.test.ts` does for its hook, with Expo
Router's `Stack`, the map and the notices replaced by a probe that reads the form's context. Each read answers later.
`BlockMove` has no context: its probe reads what the map and the notice are given, and it already waits today, so its
case is there to stay green. The test checks the form's state, not its drawing; stories and devices show that.

### Look

Nothing looks different: a waiting form is still `FormWaiting`. Effort small, deviation none. What a person notices is
that the form is there at once.

| What changes on screen              | How it moves                                                     |
| ----------------------------------- | ---------------------------------------------------------------- |
| The form opens with values, no wait | It comes in with its page, as any form whose row is read at once |
| A waiting form gets its values      | As today: the form replaces the empty page in one step           |

### Measurement

A harness runs in a release build on the simulator against a local stack, with a delay of 0, 40 and 150 ms each way. It
calls the app's own `saveRoute` and `readEditedRoute`: save, then read on each sync until the form would open. It gives
the share of saves after which the form waits, and for how long. It is scratch and never committed: a module
`apps/native/src/measure.ts`, started from `src/app/_layout.tsx`, with the addresses in `app.config.ts` and
`metro.config.js`. The module and the results go into a comment on the issue, without addresses, so that the
second run uses the same one.
`src/temp/debug/measure.ts` measures the start and the first sync and does not fit.

### Measured

Before, release build on the iOS Simulator, on a busy machine. The form is opened right after the save was accepted.

| Connection                              | Saves | Form waits | Median  | Longest         |
| --------------------------------------- | ----- | ---------- | ------- | --------------- |
| no delay                                | 20    | 12         | 69 ms   | 168 ms          |
| 40 ms each way                          | 20    | 20         | 199 ms  | 387 ms          |
| 150 ms each way                         | 20    | 20         | 411 ms  | 514 ms          |
| three more saves behind it, any of them | 15    | 15         | 1433 ms | 2185 ms         |
| sync connection silent, 40 ms           | 2     | 2          |         | 10 s and > 40 s |

"Waits" counts above 50 ms. One save alone is hardly seen. Several in a row, as when a block's routes are corrected, show
an empty form for one to two seconds, and a connection that is open but dead shows it until it is replaced.

After, same build type, stack and harness:

| Connection                              | Saves | Form waits | Median | Longest |
| --------------------------------------- | ----- | ---------- | ------ | ------- |
| no delay                                | 20    | 0          | 1 ms   | 4 ms    |
| 40 ms each way                          | 20    | 0          | 1 ms   | 6 ms    |
| 150 ms each way                         | 20    | 0          | 1 ms   | 7 ms    |
| three more saves behind it, any of them | 15    | 0          | 2 ms   | 6 ms    |
| sync connection silent, 40 ms           | 4     | 0          | 2 ms   | 2 ms    |

### Subtracted first

`NOTHING`, the empty strings in `EditSteps` and the use of `EMPTY` for an edited ascent go before the field state is
built (#1989). The seams under test are `createUploader` and `enqueue` on a real device database, the forms' own reads, the
server's save functions, and the forms' state; each is a public entry that other modules call.

## Risks / Trade-offs

- [The device holds a value the server tidied, and the next save is a conflict] → D3's tests per kind of field.
- [A refusal path that does not go through `end()`] → it is the only place that stores a refused outcome; a test covers
  an intent refused unsent.
- [A partial sync brings a row before its tags, first ascensionists or location, and clears `pending`] → as today, a form
  opened in that moment shows the refused entry. Saving then also clears the name. The server applies lists as
  differences and compares a location, so nothing of someone else's is lost.
- [Two refusals of one row are kept, and the first is saved again with what the second wanted] → the second can then
  report a conflict that is none. The form shows it and saves with "Mine". Rare, accepted.
- [One more local table in the web app's database] → PowerSync creates a local table when it opens the
  database, without a migration.
