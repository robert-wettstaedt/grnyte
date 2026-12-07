# Design

## Context

See proposal.md (Why) and `specs/guidebook/block-order/spec.md` for the behaviour.

- `blocks.reorder` (`block/mutators.server.ts:41-43`) runs `reorderBlocksRow` (`block/order.server.ts:43`) under
  `asCaller`. The handler reads the area's live blocks in stored order with its own `findMany` (`order.server.ts:53-58`),
  the same read `liveIdsIn` (`order.server.ts:21`) already does for `area/merge.server.ts` and `block/move.server.ts`,
  and builds the full new order it passes to `renumberArea`. `requireRow` returns the stored area row
  (`remote/require.server.ts`), which carries `regionFk`.
- The schema reserves the reorder shape: `changes` carries the event object columns, set "only when a single call
  moved several rows (a block reorder)", which "lets a block's log find a reorder whose object is its area"
  (`schema.ts:1695-1697`). Readers already use it: the log query matches an event through `changes.<object column>`
  (`event/queries.ts:212-227`), and a line takes its change's own object (`event/line.ts:35-37,115-118`). The unique
  index on `(event_fk, column_name)` forces one column name per block; the sync-flag fixture writes `order:<blockId>`
  (`powersync/syncFlags.server.test.ts:602-606`). No production code writes it yet.
- `insertEvent` folds into an open event keyed on actor, object, region and metadata within 15 minutes, gated by
  `joins` (`event/event.server.ts:128-129,383-399`). An `update` may join an open `create`. `writeChanges` keeps each
  column's first `oldValue`, takes the latest `newValue`, deletes rows that ended where they started, and deletes the
  event when none is left and nobody responded (`event.server.ts:295-351`). `EventChange` (`event.server.ts:33-37`)
  has no object, so `writeChanges` cannot set `changes.block_fk` today.
- Headlines come from `VERBS`, keyed by `objectType:verb:columnName` (`event/verbs.ts:544-572`). An entry with no
  `field` renders no change view (`event/change.ts:158-162`). `names: 'parent'` makes the card name and row the
  line's parent (`event/entity.ts:205`, `event/cardView.ts:557`), and a line's parent is copied from its event
  (`event/line.ts:122-123`): for an area event that is the area's own parent (`event/mapper.ts:167`), not the area.
  The push digest builds its one line from the event plus the first change's column, with no change object
  (`notification/digestRun.server.ts:118-120`, `notification/digest.server.ts:253-262`). Event metadata is read
  decoded only as `deletedAscent`, `deletionScale` and `topo` (`cardView.ts:245,485`, `change.ts:434`), raw only for
  `user` and `remove` events (`line.ts:82,121`) and as part of the grouping key (`grouping.ts:172`); nothing reads
  the free-text `text` kind. A card speaks one sentence only when all its lines
  share one key and one subject (`cardView.ts:633-645`); `eventRefs` counts each line's own subject
  (`entity.ts:199-201`).
- `event/cases/coverage.test.ts` fails when a write site has no case; `BLOCK-07a` (`event/cases/block.ts:528-536`) is
  this write site's case and says nothing is written.
- Engines: `blocks.reorder` is not in `powersync/queueable.ts`, so both builds run the same server mutator. No new
  Zero query, mutator or remote function.

## Goals / Non-Goals

**Goals:**

- Write the reserved shape so the existing readers (block log, per-block lines, PowerSync flags) light up.
- Keep the fold, undo and empty-update rules of `writeChanges` as they are.

**Non-Goals:**

- No change to fold rules, `FIELD_EDIT_OBJECT_TYPES`, burst grouping or notification dispatch; the digest only
  carries a change's object it already stores.
- No schema change and no migration.

## Decisions

### D1. One area event, one change row per moved block

`reorderBlocksRow` reads the stored order with `liveIdsIn(db, areaId)` in place of its own `findMany`; that one list
feeds both the renumber and the event. It compares each block's index there with its index in the new order. If none moved it
returns without writing (spec: "A save that moves nothing records nothing"). Otherwise it calls `insertEvent` with
object `{ type: 'area', id: areaId }`, `regionFk` from the `requireRow` row, `actorFk` from `ctx.user`, verb `update`
and the reorder metadata (D3), then `writeChanges` with one change per moved block: column `order:<blockId>`, object
`{ type: 'block', id }`, old and new position as text. The handler's `Pick<Context, ...>` widens to include `user`;
the mutator already spreads the whole `ctx`.

- Per-block rows, not one row holding the whole id list: the readers above expect them, a block's log finds the
  reorder through its own row, and an undo is judged per block, so a block added or deleted between two saves does
  not leave a reorder that can never be undone. Cost: one row per moved block per save.
- `createUpdateEvent` is not used: it diffs one entity and cannot name a different object per row.
- Same transaction and RLS as the renumber: the `events` insert policy (`schema.ts:1641-1656`) requires actor =
  caller and region read; `changes` rows pass the own-event child check (`schema.ts:1756-1758`).

### D2. `EventChange` gains an optional object

`EventChange` gets `object?: { type: EventObjectType; id: number | string }`; `writeChanges` sets the matching object
column (`EVENT_OBJECT_COLUMNS`) on insert. Absent keeps today's behaviour (null = the event's own object). The
`ON CONFLICT (event_fk, column_name)` merge is unchanged; a block's row keeps its object across folds because the
column name already carries the block id.

### D3. Reorders fold only with reorders

The event carries a fixed metadata constant exported from `block/order.server.ts`, not a new `EventMetadata` kind:
the fold only needs a non-null value (`event.server.ts:392`), and no reader branches on a decoded kind for an area
`update` or reads free text from it (see Context), so it decodes as the unread `text` kind harmlessly. The same
string in the grouping key keeps a reorder off a rename's entity card too. Because metadata is part of the fold key, a reorder joins only an open
reorder of the same area by the same person, never a rename (metadata null) or the area's `create`. Folded with a
different edit, the card would hold mixed keys and speak the generic "edited" sentence, and a field-less reorder row
would vanish from it. The topo reorder scopes its event the same way (`topo/edit.server.ts:34-55`).

### D4. One sentence on every surface, naming the area

- A line whose change names its own object takes the event's own object as its parent (`event/line.ts`). For a
  reorder row that is the area the event is about, so `names: 'parent'` names the area on a sector under a crag and
  on a top-level area alike. Today no production change row names its own object, so nothing else moves.
- The digest's first-change subquery (`digestRun.server.ts:118-120`) also selects that change's object columns, and
  `digest.server.ts:253-262` passes them as the line's `objectId`/`objectType` instead of `undefined`. The digest line
  then has the same shape as a card line, so one catalogue entry serves both surfaces.
- `verbId` (`verbs.ts:566-572`) reads a `block:update` column `order:<id>` as `order`, so every reorder row resolves
  to one entry.
- Entry: `{ columnName: 'order', key: 'event_blockUpdatedOrder', names: 'parent', objectType: 'block',
verb: 'update' }`. No `field`, so no positions: a list of positions or block names is long and unreadable on a
  phone, and the moved blocks' logs already carry the event. A second `area:update:order` entry for a digest line
  without a change object is not needed, and no case would reach it.
- `eventRefs` must count a reorder row's subject as its parent, so a reorder of several blocks is one subject and
  `sharedVerbKey` speaks `event_blockUpdatedOrder` instead of the generic sentence.
- The message takes `actor`, `name`, `person` like `event_areaUpdatedName`.

### D5. Case `BLOCK-07a` becomes recorded

Keep its id and domain; set `writer` to the new call in `order.server.ts`, list the expected event and its per-block
changes, rewrite `expected`, and refresh the render snapshot. The existing "add a block" case staying unchanged is
the guard that other order writers record no reorder rows.

## Risks / Trade-offs

- [D4's subject rule could change upload cards, which also use `names: 'parent'`] → Scope it to the reorder entry
  (or prove no upload case changes); the render snapshot for every non-reorder case must stay byte-identical.
- [A burst card holding a rename event and a reorder event reads "edited North"] → Same as any burst of mixed edits;
  each event still reads correctly in the area's log.
- [A full reorder of a large area writes one row per block] → Bounded by the area's block count, in one statement.
- [Tabs on the old build render reorder rows] → No `order` entry there, so each row degrades to
  `DEGRADED['block:update']` (`verbs.ts:508,555-562`) and the card to a generic "n edits"; no positions shown;
  resolves on reload.

## Migration Plan

None. Ship the app as usual; the mutator name and args are unchanged, so zero-cache needs no redeploy first.
Rollback: an older build renders existing reorder rows with the generic sentence.

## Open Questions

- Whether D4's subject rule is a per-entry opt-in or a change to how `names: 'parent'` counts subjects. Either meets
  the spec; the apply picks the one that leaves every upload case's snapshot unchanged.
