# Design

## Context

- The queue (`enqueue`, the drain, refusals, `createEntry`, `deleteEntry`, `restoreEntry`) is in
  `packages/shared/src/queue/`. A mutator is queued when its name has an entry in the list the app hands to it:
  `nativeQueueable` in the native app (`apps/native/src/sync/native.ts`, `sync/start.ts`), `queueable` in the PWA.
- `sharedQueueable` (`packages/shared/src/queue/queueable.ts`) holds the 13 entries both apps queue. The PWA's
  `queueable` spreads it and adds 20 entries from `apps/web`.
- The edit entries went to shared before: schema in `packages/shared/src/entities/guidebook/<name>/schema.ts`, entry
  in `queue.ts` beside it, and web files import both from `@grnyte/shared`.
- The nine entries of this change are in `apps/web/src/lib/entities/guidebook/{area,block,route}/write/queue.ts`. The
  delete and restore entries are one line each over `deleteEntry` and `restoreEntry`, which are shared already.
- The shared package compiles without DOM types (`packages/shared/tsconfig.json`, `lib: ES2022`, `types: []`), so
  `URLSearchParams` does not compile there.
- A native form saves a queued write with `saveQueued` and `useQueuedSave` (`apps/native/src/forms/actions/`), as the
  edit forms do. The direct save of issue 1992 (change `direct-server-write`) gets a hook with the same `busy`, `cancel`, `refusal` and
  `submit`. Nothing is added here for forms.

## Options checked

1. Move the entries as they are. Taken: it is how the edit entries became shared, and it leaves one copy of each.
2. Let the native app import the entries from `apps/web`. Ruled out: the app cannot depend on the web package, and
   the entries import `$lib` paths.
3. Write native entries of their own. Ruled out: two copies of an optimistic write drift apart.

No library is involved: the entries are the app's own code over PowerSync's transaction, already used in shared.

## Decisions

### 1. Where each piece goes

| Piece | From (`apps/web/src/lib/`) | To (`packages/shared/src/`) |
| --- | --- | --- |
| `rowId`, `deviceUuid` | `components/forms/validation/schemas.ts` | `forms/fields.ts` |
| `areaToken`, `areaIdsOf` | `entities/guidebook/area/model/areaIds.ts` (file deleted) | `entities/guidebook/area/areaIds.ts` (new) |
| `areaChain` | `entities/device/deviceMoves.ts` | `entities/guidebook/area/chain.ts` (new) |
| `createAreaSchema` | `entities/guidebook/area/model/dto.ts` | `entities/guidebook/area/schema.ts` |
| `createBlockSchema` | `entities/guidebook/block/model/dto.ts` | `entities/guidebook/block/schema.ts` |
| `createRouteSchema` | `entities/guidebook/route/model/dto.ts` | `entities/guidebook/route/schema.ts` |
| `areaCreateQueue`, `areaDeleteQueue`, `areaRestoreQueue` | `entities/guidebook/area/write/queue.ts` | `entities/guidebook/area/queue.ts` |
| `blockCreateQueue`, `blockDeleteQueue`, `blockRestoreQueue` | `entities/guidebook/block/write/queue.ts` | `entities/guidebook/block/queue.ts` |
| `routeCreateQueue`, `routeDeleteQueue`, `routeRestoreQueue` | `entities/guidebook/route/write/queue.ts` | `entities/guidebook/route/queue.ts` |

- The web `schemas.ts` keeps exporting `rowId` by re-exporting it from shared, as it already does for
  `passwordSchema` and `usernameSchema`, so its other importers stay untouched. `deviceUuid` has no web user left
  once the create schemas have moved, so it is not re-exported.
- Every other moved name is imported from `@grnyte/shared` by its web users directly, as `updateAreaSchema` is. No
  re-export from `dto.ts`.
- `areaChain` is typed with `Transaction` from `@powersync/common`, which `@powersync/web` re-exports, so the web
  callers (`deviceMoves.ts`) pass theirs unchanged. The `areaChain` in `area/model/resources.svelte.ts` is another
  function of the same name, a query builder, and stays.
- Folder limits: `packages/shared/src/entities/guidebook/area/` goes from 3 to 5 modules; `block/` and `route/` gain
  none, because the entries join the existing `queue.ts` and the schemas the existing `schema.ts`.
- The three web `write/queue.ts` files keep their move and merge entries (and the block's reorder and pin).

### 2. One line changes its spelling

`blockCreateQueue.reopen` builds `?lat=..&long=..` with `URLSearchParams`, which shared code cannot name. It becomes
the `params` argument style that `parentlessHref` already uses: `key=encodeURIComponent(value)` joined by `&`. For
`lat` and `long`, which are numbers written as text, both spellings give the same string. `queue.creates.server.test.ts` ("opens the add form in its sector when refused, with its pin") already holds that
href and is only seen red once.

### 3. The lists

- `sharedQueueable` gains the nine entries. `nativeQueueable` spreads it, so the native app queues them with no
  change under `apps/native`.
- The web `queueable.ts` drops its nine lines and their imports; they arrive through the spread. Its comment says
  what is left.
- `queueable.contract.server.test.ts` already holds that the stored shapes cover exactly the names of
  `{ ...queueable, ...nativeQueueable }`. It is the test for this change: dropping `'areas.create'` from
  `sharedQueueable` turns it red, because the web list then lacks a name the contract has.

### 4. What the native app does with the new names

- `refusalNotice`, the refusal cards and the kept refusals read `describe`, `text` and `reopen` through the entry,
  for any name. `describeRow` answers the kinds `area`, `sector`, `block` and `route`, which the app words already.
- `openHref` (`apps/native/src/ui/refusals/openHref.ts`) offers "Open" only for the edits and `ascents.create`, so
  the PWA paths these entries answer from `reopen` are never opened in the app.
- No native screen enqueues one of the nine yet.

### 5. Data

- Reads: none added. Writes: no mutator changes; the nine stay mutators queued on the device.
- Schema changes: none.

## Verification

- Web: the queue tests (`queue.creates`, `queue.deletes`, `queue.moves`, `deviceMoves`, `deviceMerges`,
  `rowByUuid`, the contract test) pass with only their imports changed.
- Shared and native: type checks and tests pass.
- Device: an uncommitted probe on the debug page of a development build, against a throwaway local stack, in three
  steps, each made in airplane mode and checked in psql after the connection is back. A delete whose restore is
  queued behind it is not sent unless it was tried already (`cancelledUnsent` in `packages/shared/src/queue/queue.ts`), so the two are
  checked apart:
  1. `areas.create` under an existing area: the row shows on the device at once and exists on the server once.
  2. `areas.delete` of an area that has blocks, so that it is soft-deleted: it leaves the device and `deleted_at`
     is set on the server.
  3. `areas.restore` of that area, named by its uuid as in step 2 (the device ignores a serial here), with
     `mode: 'soft'`: it is back on the device and live on the server.

  On an iPhone simulator and the Android phone. No native build is made: the change is JavaScript only and the installed development build
  loads it from Metro.

## Size

About 41 changed files without tests, most of them a one-line import. The second half is issue 2013, so this
half is not split again.
