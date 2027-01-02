# Design

## Context

- A mutator is queued when its name has an entry in the list the app hands to the queue: `nativeQueueable` in the
  native app, `queueable` in the PWA. `sharedQueueable` (`packages/shared/src/queue/queueable.ts`) holds the 30
  entries both apps queue. The PWA's `queueable` spreads it and adds the three topo entries, nothing else.
- The three entries are in `apps/web/src/lib/entities/guidebook/topo/write/queue.ts`. They use shared queue helpers
  (`markPending`, `nidOf`, `deviceNid`, `deviceRefs`, `describeRow`, `onDevice`, the key builders) and
  `convertPathToPoints`, all shared already. What is still web: the two schemas in `topo/model/dto.ts`,
  `listedFirst` in `topo/lines/order.ts` (the server's `topo/write/edit.server.ts` uses it too), and one call of
  `crypto.randomUUID()`.
- The shared package compiles without DOM types, so `crypto` has no name there (the native app adds
  `crypto.randomUUID` itself, in `apps/native/src/polyfills.ts`). Shared device inserts write SQLite's `uuid()`,
  which PowerSync adds on both systems, inline in their `values (...)`: `block/pin.ts`, `route/tags.ts`.
- `topoLineSchema` holds its `topType` values to the web type `TopoLine['topType']` with `satisfies`.
- `packages/shared/src/entities/guidebook/topo/` holds 2 modules (`change`, `permissions`).
- The native app words a refusal by the entry's `describe`: `what: 'lines'` and `'reorder'` have their texts
  (`apps/native/src/sync/refusal.ts`).

## Options checked

1. Move the entries and what they call as they are. Taken: it is how every other entry became shared (issues 2008
   and 2013), and it leaves one copy of each.
2. Let the native app import from `apps/web`. Ruled out: the app cannot depend on the web package.
3. Write native entries of their own. Ruled out: two copies of an optimistic write drift apart, and the parity tests
   hold only the web copy to the server.

No library is involved: the entries are the app's own code over PowerSync's transaction, already used in shared.

## Decisions

### 1. Where each piece goes

| Piece                                                         | From (`apps/web/src/lib/entities/guidebook/topo/`) | To (`packages/shared/src/entities/guidebook/topo/`) |
| ------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------- |
| `reorderToposSchema`, `saveTopoLinesSchema`, `topoLineSchema` | `model/dto.ts`                                     | `schema.ts` (new)                                   |
| `listedFirst`                                                 | `lines/order.ts` (file deleted)                    | `order.ts` (new)                                    |
| `topoLinesQueue`, `topoDeleteQueue`, `topoReorderQueue`       | `write/queue.ts` (file deleted)                    | `queue.ts` (new)                                    |

- Every moved name is imported from `@grnyte/shared` by its web users directly. No re-export from `dto.ts`.
- The web `dto.ts` keeps `TopoLine`, `TopoView`, `createTopoSchema` and `replaceTopoImageSchema`.
- The top types: the shared `schema.ts` exports the type `TopType` of the line schema's enum, and the web
  `TopoLine['topType']` is that type, so the `satisfies` is no longer needed.
- The id of a new line: `uuid()` inline in the insert's `values (...)`, as `block/pin.ts` does. The PWA's SQLite
  has the same function, so its behaviour is the same: a random v4 uuid.
- Folder limits: the shared `topo/` goes from 2 to 5 modules. The web `topo/lines/` keeps its fixture and test.

### 2. The lists

- `sharedQueueable` gains the three entries. `nativeQueueable` spreads it, so the native app queues them with no
  change under `apps/native`.
- The web `queueable.ts` is deleted. Its importers (`sync/powersync/db/db.svelte.ts`, `sync/write/write.ts`,
  `ui/connectivity/engine.ts`, the queue tests) import `sharedQueueable` from `@grnyte/shared/queue/queueable`.
  `sync/write/write.test.ts` mocks that module instead, keeping its other exports.
- The web still sends `users.updateSettings` at once: it takes `sharedQueueable`, not `nativeQueueable`.
- `queueable.contract.server.test.ts` holds the stored shapes to the names of `nativeQueueable` alone, which
  holds every name the web queues. Leaving `'topos.saveLines'` out of `sharedQueueable` turns it red.
- `CONTEXT.md`, `apps/web/.claude/rules/write-queue.md`, the comment at `apps/web/src/lib/sync/zero/mutators.ts:19`
  and `.agents/skills/scaffold-entity/SKILL.md` (which still sends a web-only entry to a web `write/queue.ts`) name
  the one list.

### 3. What the native app does with the new names

- The refusal cards read `describe` and `reopen` through the entry. `openHref`
  (`apps/native/src/ui/refusals/openHref.ts`) offers "Open" only for the edits and `ascents.create`, so the PWA
  paths these entries answer from `reopen` are never opened in the app.
- No native screen enqueues one of the three yet.

### 4. Data

- Reads: none added. Writes: no mutator changes; the three stay mutators queued on the device.
- Schema changes: none.
- State changes a person can see: none. No screen is touched.

## Verification

- Web: the queue tests (`queue.creates`, `queue.edits`, `queue.deletes`, `queue.moves`, `queue.favorites`,
  `queue.local`, `deviceMoves`, the contract test, `write.test.ts`) and the topo server tests pass with only their
  imports changed.
- Shared and native: type checks and tests pass.
- Device: an uncommitted probe on the debug page of a development build, against a throwaway local stack, in three
  steps, each made in airplane mode and checked in psql after the connection is back, on a block with two topos
  the signed-in person uploaded and a route:
  1. `topos.saveLines` of one new line on the route: the line is on the device at once and the topo's row is marked
     as waiting, and `topo_routes` on the server holds its path after.
  2. `topos.reorder` of the two topos, `was` built as `orderFingerprint` does: the device shows the new order at
     once, and `topos."order"` on the server holds it after.
  3. `topos.delete` of one topo: it leaves the device at once with its lines, and the server's row is gone after.

  On an iPhone simulator only: issue 2017 asks for one development build, and the change is JavaScript over the
  same SQLite on both systems, with no code that differs by system. It is no Android check of the queue's way to
  the server: that run moved from issue 2008 to issue 2013
  (`openspec/changes/archive/2027-01-02-native-offline-writes/tasks.md`) and is owned there, not by this change:
  the comments of issue 2013, which is open, record it as owed and to follow. No
  native build is made: the installed development build loads the change from Metro.

## Size

About 15 changed files without tests, most of them a one-line import.
