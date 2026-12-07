# Proposal

## Why

Saving a new block order at `/areas/:id/blocks/order` changes the guidebook order every reader sees, but it writes no
event. A maintainer who had the area open learns nothing, neither the area's log nor a moved block's log shows it,
and `CONTEXT.md` already calls a block reorder "one `Update` on the area". The schema reserves a shape for it
(`schema.ts:1695-1697`: the area's event, with change rows that each name a moved block) and the readers for that
shape exist, but nothing writes it. The same action on a topo is logged. Event case `BLOCK-07a` records the gap.

## What Changes

- A save on the reorder page that moves at least one block records one `update` event on the area, with one change
  row per moved block. Each row names its block and holds the block's position before and after.
- A save that moves nothing records nothing. Reorders of the same area by the same person within 15 minutes fold into
  one event; a block moved back to where it started drops out, and the event goes when no block is left moved.
- A reorder never folds with a different edit to the area (a rename, the area's creation), so its card always says
  what happened.
- "Sort by distance" records the same event, because it saves through the same mutator.
- The event shows in the feed and in the area's log, appears in each moved block's log, and reaches people who have
  guidebook-edit notifications on. The person who reordered is not notified.
- New headline: "{actor} reordered the blocks in {name}" / "You reordered the blocks in {name}", in English and German,
  naming the area. No before/after positions on the card.
- Event case `BLOCK-07a` changes from silent to recorded.

No URL, remote function export, mutator name, mutator args or `manifest.id` changes, and no schema change. Not
client-breaking: a tab loaded before the deploy finds no catalogue entry for the new rows and falls back to the
block's generic "edited" sentence (`DEGRADED['block:update']`, `event/verbs.ts`); it never shows the stored positions.

## Non-goals

- No backfill: past reorders were overwritten and never logged.
- Creating, restoring, moving or merging blocks, and merging areas, keep their own event and record no reorder rows.
- No before/after positions or block list on the card.
- No change to how the feed, burst grouping or notification dispatch treat area edits.

## Capabilities

### New Capabilities

- `guidebook/block-order`: how a maintainer's saved block order for an area is recorded in the area's and the moved
  blocks' history and surfaced to readers.

### Modified Capabilities

(none)

## Impact

- Entity modules: `src/lib/entities/block/` (`order.server.ts`, `reorder.server.test.ts`), `src/lib/entities/event/`
  (`event.server.ts`, `line.ts`, `verbs.ts`, `entity.ts` for the headline subject,
  `cases/block.ts` and its render snapshot).
- Notifications: `src/lib/entities/notification/` (`digestRun.server.ts`, `digest.server.ts`): the push digest
  carries the first change's object so it speaks the same sentence as the card.
- Storybook: `src/lib/components/EventFeed/` (`fixtures.ts`, `EventCard.stories.svelte`); the Catalogue and Wording
  stories pick up the new cases from `EVENT_CASES` unchanged.
- Route: `/areas/[id]/blocks/order` (behaviour only; no code change expected).
- Tables written: `events`, `changes` (new rows only, using the existing `changes.block_fk`; no schema change).
- Copy: one new key, `event_blockUpdatedOrder`, in `messages/en.json` and `messages/de.json`.
- Both sync engines: `blocks.reorder` is not queueable and runs the same server handler on Zero and PowerSync; the
  PowerSync sync-flag triggers already key a change's own object (`drizzle/0156`).
