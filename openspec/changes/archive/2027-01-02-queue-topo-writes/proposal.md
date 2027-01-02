# Queue the topo writes (lines, order, deletion) in the native app

## Why

The owner decided that the native app has full parity with the PWA: what works offline there works offline in the
app. The PWA queues saving a topo's lines, reordering a block's topos and deleting an own topo photo on the device
(main spec `sync/offline-writes`). The queue itself is in `packages/shared/src/queue/`, but these three queue entries
live in `apps/web`, so the native app cannot queue them. They are the last entries that only the web holds. The
native topo editor (issue 2004) waits for this.

## What Changes

- The queue entries `topos.delete`, `topos.reorder` and `topos.saveLines` move from `apps/web` to `packages/shared`,
  beside the entries that moved before, and join `sharedQueueable`. The native list `nativeQueueable` spreads it and
  so holds them.
- What they call moves with them: `reorderToposSchema`, `saveTopoLinesSchema` with its line schema, and
  `listedFirst`.
- A new line's id on the device comes from SQLite's `uuid()` instead of `crypto.randomUUID()`, which the shared
  package has no type for. Both answer a random v4 uuid.
- The PWA's own list (`apps/web/src/lib/sync/powersync/queue/contract/queueable.ts`) is deleted. Its importers take
  `sharedQueueable`, which now holds the same names.

Nothing is client-breaking: no URL, remote function, mutator name, args shape or `manifest.id` changes. The server
accepts exactly what it accepted before.

## Non-goals

- Any screen, form or button in the native app: issue 2004.
- What a form proves besides the ids: `was` of `topos.reorder` (`orderFingerprint`) is built by web code that stays.
  It moves with the native form that first needs it (issue 2004).
- Native paths for `reopen`, and "Open" on a refused topo write in the app. They come with the editor.
- Adding or replacing a topo photo (`topos.create`, `topos.replaceImage`): online only in the PWA too, sent with the
  direct save of issue 1992. Their schemas stay in the web `dto.ts`.
- Recording a first native build at a mutator: no native build calls these writes yet. The form that first calls
  one records it.
- Any change to what the server accepts.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/native-client`: the native app can queue saving a topo's lines, reordering a block's topos and deleting an
  own topo photo.

## Impact

- `packages/shared/src/entities/guidebook/topo/`: new `schema.ts`, `queue.ts`, `order.ts`
- `packages/shared/src/queue/queueable.ts`
- `apps/web/src/lib/entities/guidebook/topo/`: `write/queue.ts` and `lines/order.ts` (deleted), `model/dto.ts`, and
  the importers of the moved names
- `apps/web/src/lib/sync/powersync/queue/contract/queueable.ts` (deleted) and its importers under
  `apps/web/src/lib/sync/` and in `apps/web/src/lib/ui/connectivity/engine.ts`
- `apps/web/src/lib/entities/device/deviceMoves.server.test.ts` (an import), `.fallow-health-baseline.json` (the
  moved file's entry), and where the list is: `CONTEXT.md`, `apps/web/.claude/rules/write-queue.md`, a comment in
  `apps/web/src/lib/sync/zero/mutators.ts` and `.agents/skills/scaffold-entity/SKILL.md`
- No table, route or synced stream changes.
