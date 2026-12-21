# Design

## Context

See `proposal.md` for why. "Web" paths are relative to `apps/web/src/lib/`, "shared" paths to `packages/shared/src/`.
CONTEXT.md defines **intent**, **queued write**, **refusal** and **device id**. An **entry** (`QueueEntry`) is what one
mutator gives the queue: how to show the write on the device at once (`apply`), and hooks that say which rows it
creates, edits or needs.

The facts that shape the approach:

- `sync/powersync/queue/queue.ts` holds `createUploader`, `enqueue`, the reads of the queue, and the SQL helpers the entries
  share. `queue/contract/queueable.ts` maps 33 mutator names to entries from eight `write/queue.ts` files.
- An intent is stored as the mutator's name and its **unparsed** arguments. The device parses them only to write the
  optimistic row; the server parses them again with the same schema.
- The ascent, notification, reaction and favorite entries import `queue/contract/subject.ts`, `entities/ref/subject.ts`,
  `deleteEntry` from `entities/device/deviceRemoval.ts`, and their `model/dto.ts`, which also holds types that need Zero or
  `DisplayName`. The guidebook entries also import the device's move and merge code and four more DTO files.
- `add-native-app` has the native app save, mark the inbox read, and create a block or a parking spot by a long press on the
  map (#1292). Its other adding, and editing, moving, merging and deleting, are left to later changes.
- `packages/shared/AGENTS.md` forbids `$lib`, Svelte and Paraglide, takes PowerSync from `@powersync/common`, and allows
  one web global, `URL`. Probed: the database and transaction types of `@powersync/common`, `web` and `node` are assignable
  to each other.
- Four things in this code break one of those rules or the library's ES2022 typecheck:
  - `formError` takes its key type from Paraglide. 128 web files use it.
  - `describeRow` in `queue/contract/subject.ts` calls `toDisplayName` and `blockName`, which translate.
  - `crypto`, `URLSearchParams`, `setTimeout` and `AbortController` are globals the library does not declare. React Native
    has no `crypto`.
  - `findLast`, and the regular expression in `isEmoji`, whose `v` flag needs a newer target. Whether Hermes, the native
    app's engine, takes that flag is not known. A literal it cannot read would stop the whole bundle from loading.
- `db.svelte.ts` is the only reader of `describe`. It builds the refusal notices from `write_outcomes` each time, so a
  subject's name is never stored.
- `queueable.contract.json` holds one stored shape per mutator and form, and its test checks that the server accepts each
  and drops no field.

Reads, writes and remote functions: none change kind. No schema change and no backfill.

## Goals / Non-Goals

**Goals:** one queue for both apps; every intent already on a device parses, sends and shows as before; git follows the
moved files.

**Non-Goals:** see the proposal.

## Decisions

### 1. Layout

```
packages/shared/src/
  forms/
    zod.ts             the zod wrapper with its locale
    fields.ts          intFromString, stringToInt, stringToIntOptional, rowIdFromString
    formError.ts       new, see 3
  queue/
    queue.ts           from queue/queue.ts
    queueable.ts       new: the ten entries, and READ_STATE
    subject.ts         from queue/contract/subject.ts
    keys.ts            from entities/ref/subject.ts
    deviceRemoval.ts   from entities/device/
    queue.harness.ts   the test database, for this package's tests and the web's
  entities/
    logbook/ascent/    schema.ts, queue.ts
    logbook/favorite/  schema.ts, queue.ts
    feed/notification/ schema.ts, queue.ts
    feed/reaction/     schema.ts, queue.ts
  upload/limits.ts
```

The web's `queue/contract/queueable.ts` keeps its place and becomes the library's table plus the 23 guidebook entries, so
its importers and the contract test still see all 33. The guidebook entries stay where they are and import the
library's helpers. `queue.ts`, `subject.ts` and `deviceRemoval.ts` move whole, although a few of their helpers serve only the
guidebook entries: splitting them would put one set of rules in two places.

Alternative rejected: moving all 33. It would bring four more schema files and the move, merge and order rules along
for screens that belong to later changes, and touch every stored guidebook write. Each entry follows with the first native
screen that writes it: `blocks.create` with #1292, the rest with the editors.

`entities/` repeats the web's folders, so a file is found where it was. `package.json` gains `./entities/*`, `./forms/*`,
`./queue/*` and `./upload/*` in `exports`, and the matching `#` entries in `imports`; `*` also matches the subfolders. Web files
import the shared modules directly, with one exception in 2.

### 2. Zod, once

Zod's locale is one global setting, and a schema built without the wrapper answers "Invalid input". So the wrapper moves
to `forms/zod.ts`, and the web's `zod.ts` becomes `export * from '@grnyte/shared/forms/zod'`. This is the one re-export:
130 files and a lint rule name that path. The lint exemption for `zod/mini` moves to the shared file.

Alternative rejected: a second wrapper in the library. Two copies of one global setting can drift.

### 3. `formError` in the library is typed by the catalogue

`forms/formError.ts` exports `formError(key, params?)`, with `key` a `keyof` the type of `messages/en.json`, imported as a type
through a new `#messages/*` entry. Nothing is loaded at runtime. Probed from both packages: an unknown key fails to compile.

The web's `formError` keeps its name, its place and its stricter types (each key's own parameters, and the `FormMessage`
brand) and calls the library's. Its 128 users do not change. The text it builds is the same, which matters because
the queue stores one: `{"message":"error_server_title"}` in `write_outcomes`.

The library's version does not check parameter names. Its schemas use one message with a parameter, `form_charsMax` with
`count`.

Alternatives rejected: passing `formError` into every schema, which turns constants into functions; a plain `string` key,
which loses the check.

### 4. The queue gives the stored name, the web app names it

`describeRow` returns `name` as stored (`''` when empty) and, for a block, its `order`. `Subject` gains `order?: number`. A new
web module `sync/powersync/db/namedSubject.ts` turns it into the subject the notice shows: `blockName` when there is an
order, else `toDisplayName`. `subjectOf` in `db.svelte.ts` calls it, and nothing else reads `describe`.

A refused create whose row is gone has no order, so a nameless block there reads "Unnamed", as today.

Alternative rejected: building the table with a function that takes the translations. Every importer and test of
`queueable` would change, for one call.

### 5. No new globals but timers

- **Ids.** `enqueue` takes its write id from SQLite: `uuid()`, which PowerSync adds on every
  platform. Probed on the Node SDK: a v4 uuid, inside a write transaction. The web's wasm files hold it too. `randomId`
  stays in the web app for ids its forms make.
- **Query strings.** `parentlessHref` builds one with `URLSearchParams`. Its values are ids and coordinates, so joining them
  with `encodeURIComponent` gives the same text.
- **`setTimeout`, `clearTimeout`, `AbortController`.** `answerOf` needs them and every runtime has them, React Native
  included. `globals.d.ts` declares them, and the package's `AGENTS.md` says so.
- **`findLast`** becomes `filter(...).at(-1)`.

Alternative rejected for ids: declaring `crypto` and leaving the native app to add it. A missing polyfill would show only
when somebody saves something offline.

### 6. The emoji check is built when it is used

`isEmoji` builds its expression with `new RegExp(..., 'v')` when called, so loading the queue never depends on the flag.
Browsers and the server answer as today. On an engine without the flag, the call throws and the reaction is not queued.
It must not answer "yes" instead, because the server uses the same check. #1374 checks this in Release builds on
iOS and Android, and replaces the expression if it throws.

### 7. Proving that queued writes survive

- Before anything moves, a throwaway test parses every shape in `queueable.contract.json`, and wrong ones for every check
  of the ten moved schemas, with the server's validators and writes the results and errors to a file. After the last move it runs again, and the two
  files must be equal.
- The contract test and its JSON stay in the web app, next to the server mutators they check. The JSON must not change.
- The tests of the queue and its entries move with the code and keep their expected values. Those that need web code
  stay and import the library: those that queue a guidebook write (one case of `queue.favorites` among them), `deviceIds`,
  `undo`, `queue.local`, the parity tests in `entities/device/`, and the inbox case of `queue.server.test.ts` that reads
  through the web's mappers. The emoji case there reads its card with the shared `cardRow` instead of the web's `toEventRow`,
  which only wraps it.
- One drive queues writes on the old build and sends them with the new one.

### 8. `refused(entry, outcome)`

`refused` gets the intent (`args`, `id`, `name`) and its `Outcome`, right after the outcome is stored, for every way an
intent ends refused: the server refused it or failed on it three times; an earlier edit, move, merge or reorder it depends
on was refused; or the create it needs was refused, also under a restored row. A dropped write is not refused and calls
nothing.

A write refused because of an earlier one is reported too. The native app can tell them apart without a new field:
`write_outcomes.cause` is already stored when the callback runs, under the same id.

If the app is closed between storing the outcome and completing the transaction, the intent is sent again and `refused` may be
called again with the same id. The native app uses the id as the notification's identifier.

A known bug limits this. A refused edit, move, merge, reorder or restore marks its rows refused under its own id. If the app
closes after the mark, the retry takes that mark for an earlier refusal and overwrites the outcome with the write itself as
`cause` and no message, so the notice disappears. The web app has this bug today, and this change moves it unchanged. A safe
fix has to decide whether such a write is sent again, for edits and for restores, so it gets its own change (see Discovered
in `tasks.md`). Until then `refused` is not called for an outcome whose `cause` is its own id: that refusal was already
reported, with its message.

`refused` returns nothing and is not awaited. An error it throws is caught and dropped, because an error there would make
PowerSync retry the upload and hold every later write. The refusal itself is stored by then. An asynchronous callback
handles its own errors, and its comment says so.

Alternative rejected: watching `write_outcomes`. It cannot tell a new refusal from one already shown.

### 9. Only what the queue parses moves

Each `schema.ts` takes the schemas its entry parses, the ones they extend, and the constants they use. `model/dto.ts` keeps the
view types and the form types (`AscentFormInput`), which read the shared schema.

`deleteCommentQueue` is typed by `commentIdSchema` instead of `deleteCommentSchema`: it reads only `commentId`, and the
other one would bring the removal rules along. The `satisfies` clause that tied the ascent types to a web type goes; the
server's typed insert still holds the values to the database enum.

### 10. Upload limits

`upload/limits.ts` takes the two size limits, `extensionOf`, `isImageFileName`, `isHeic`, `isVideoFile`,
`imageMimeOf`, `imageRejection` and its type. The two functions that take a `File` ask only for `name` and `size`, or
`name` and `type`, so the native picker's result fits. The rest of `upload.ts` stays.

### 11. Remove first

These go before the move, so they are not carried into the library:

- `isEmoji`, `normalizeEmoji`, `restoreOnDevice` and `VIDEO_EXTENSIONS` are exported but used only in their own files.
- `createdWords` has one user, `subject.ts`, and moves there unexported.
- The long comments on the zod wrapper and on the moved schemas shrink to the fact a reader needs. The first still
  describes the sync engine that is gone; its fact about the locale stays, because `eslint.config.js` points to it.

### 12. Where the tests look

| Seam                                                                        | Catches                                    | Misses                                           |
| --------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------ |
| `enqueue` and `createUploader` on a real SQLite file, with a stubbed sender | what is stored, sent, refused and reported | the real server                                  |
| the schemas, through the server's validators                                | a check loosened or tightened by the move  | a rule in the handler                            |
| `namedSubject`, `formError`, `limits.ts` as plain functions                 | wording, stored text, limits               | that a screen calls them, which the drive covers |

Moved code has no failing test to write first. Its proof is that the moved tests pass with their expected values untouched.

## Risks / Trade-offs

- [A schema is changed by accident while it moves, and queued writes are refused] → Decision 7's comparison, and the
  contract test.
- [Zod ends up in the bundle twice, and one copy has no locale] → The lockfile keeps one version at the root; the locale
  test runs through the web's path.
- [The diff is large and hides a real edit] → Edits come first, in the old place, in commits of their own. The moves
  after them change import lines only.
- [`uuid()` is missing in a native SDK] → It is part of the PowerSync core every SDK loads. The first native write shows it.
- [Hermes cannot read `\p{Emoji_Presentation}` in `normalizeEmoji`, a literal] → Not known here. Such a literal would stop
  the bundle from loading, so the Release builds of #1374 show it at once.
