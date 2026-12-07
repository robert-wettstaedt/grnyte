# Tasks

Tests live at three seams only, one red test per slice: the writer (push `blocks.reorder` through the mutate
endpoint, observe through the scoped event log query in `event/queries.ts`), the card (`groupEvents` + `eventCard`
over `EVENT_CASES`, `cases/render.test.ts`) and the digest (a digest run for another member). Groups 1 and 2 add no
unit tests of their own; each is proven red at the seam task named in it.

## 1. Event plumbing

- [x] 1.1 Add the optional `object` to `EventChange` and set the matching object column in `writeChanges` (`src/lib/entities/event/event.server.ts`); verify at the writer seam: task 3.5 goes red with the column assignment removed
  - Apply note (review P13): RLS ties a change row to its own event and region (`src/lib/db/policy.ts:137-146`) but not its object columns. Document on `EventChange.object` that callers pass ids read from stored rows, never request input.
- [x] 1.2 Export a fixed reorder metadata constant from `src/lib/entities/block/order.server.ts` (no new `EventMetadata` kind; nothing reads the free-text kind, design D3); verify at the writer seam: task 3.4's rename-then-reorder case goes red with the metadata removed
  - Done in `src/lib/entities/block/order.ts` (`BLOCK_ORDER_METADATA`), not `order.server.ts`: the case catalogue imports it and Storybook cannot load a `.server` module.
- [x] 1.3 In `src/lib/entities/event/line.ts`, a line whose change names its own object takes the event's own object as its parent; verify at the card seam: both task 4.1 cases go red without the change

## 2. Copy and catalogue

- [x] 2.1 Add `event_blockUpdatedOrder` to `messages/en.json` ("You reordered the blocks in {name}" / "{actor} reordered the blocks in {name}") and `messages/de.json` ("Du hast die Blöcke in {name} neu sortiert" / "{actor} hat die Blöcke in {name} neu sortiert"), sorted, same `actor`/`name`/`person` declarations as `event_areaUpdatedName`, no em-dashes; verify paraglide compiles the key (`/add-i18n-keys`)
- [x] 2.2 In `src/lib/entities/event/verbs.ts`, read a `block:update` column `order:<id>` as `order` in `verbId` and add the one `order` entry (`objectType: 'block'`, `names: 'parent'`, `event_blockUpdatedOrder`, no `field`); verify `verbs.test.ts` and `cases/coverage.test.ts` stay green, and at the seams: task 4.2's snapshot (card) and task 3.7 (digest) go red without the mapping
- [x] 2.3 Count a reorder row's subject as its parent in `eventRefs` (`src/lib/entities/event/entity.ts`), scoped so upload cards are unchanged; verify at the card seam: the three-block sector case in 4.1 goes red without the change, and no upload case's snapshot moves

## 3. Record the event

- [x] 3.0 In `src/lib/entities/block/order.server.ts`, replace `reorderBlocksRow`'s own `findMany` of live blocks with `liveIdsIn(db, areaId)`; verify `reorder.server.test.ts` stays green before any event code lands
- [x] 3.1 In `src/lib/entities/block/order.server.ts`, widen `reorderBlocksRow`'s context to include `user`, compute the moved blocks from the `liveIdsIn` order, and when any moved write the area event with the reorder metadata and one change per moved block; verify `npx vitest run --project server src/lib/entities/block/reorder.server.test.ts` still passes
- [x] 3.2 Extend `reorder.server.test.ts`: after a save that moves blocks, the area-scoped log query returns one `update` event on the area whose lines name each moved block with its old and new position, and none for unmoved blocks; verify it fails with the write removed, then passes
- [x] 3.3 Add tests: an unchanged order, an empty submit and a stale-ids-only submit record no event; verify each goes red when the moved check is forced true
- [x] 3.4 Add tests: two reorders within 15 minutes leave one event spanning original to latest positions; reordering back drops it; a block added between the two saves does not keep the event alive; a rename of the area just before a reorder leaves two events. Observe each through the area-scoped log query, never raw table reads
  - Apply note: the area fixture inserts the area with raw SQL, so no open `create` event exists; add one case where the area's `create` event is open and assert the reorder does not join it.
- [x] 3.5 Add a test that a moved block's scoped log query (`event/queries.ts` with `scope: { type: 'block' }`) returns the reorder event and an unmoved block's does not
- [x] 3.6 Have the digest carry the first change's object: the subquery in `notification/digestRun.server.ts:118-120` also selects that change's object columns and `notification/digest.server.ts:253-262` sets them on the line; verify at the digest seam: task 3.7 goes red without it
- [x] 3.7 Add a test that the guidebook-edit digest for another member includes the reorder with the headline key `event_blockUpdatedOrder` naming the area, and the actor's own digest does not include it (`notification/digestRun.server.ts`); red without task 3.6
  - The headline half is in `digest.server.test.ts`. The actor half is the generic self-exclusion every event shares, now tested for the digest run in `routes/api/tasks/notifications/notifications.server.test.ts` ("leaves out the reader's own edits"), seen red with the filter removed.
- [x] 3.8 Run `npm run test:mutation:server -- --mutate src/lib/entities/block/order.server.ts` (read `stryker/README.md` first) and confirm no survivor in the new event code
  - Three survivors, all equivalent: the `was === position` filter and the `moved.length === 0` guard. `writeChanges` drops unchanged rows (`event.server.ts:299`) and an emptied event; the guard only saves an insert-then-delete that would fire the sync triggers.

## 4. Case catalogue

- [x] 4.1 Add a render case for a reorder of a top-level area and one moving three blocks in a sector under a crag; verify both headlines speak `event_blockUpdatedOrder` and name the reordered area itself
  - Apply note (review P16): the new cases need ids and `writer` set to `order.server.ts`; 4.2's "no other case's snapshot changed" means no case that existed before.
- [x] 4.2 Update case `BLOCK-07a` in `src/lib/entities/event/cases/block.ts`: `writer` points at the new call, `events` lists the area update with per-block changes, `expected` describes it; refresh the render snapshot and verify `cases/coverage.test.ts` and `render.test.ts` pass, the snapshot shows "reordered the blocks in", and no other case's snapshot changed
  - Apply note (review P11): once the card speaks the reorder sentence, `summaryParts` (`cardView.ts:713-716`) adds an "n edits" sub line counting moved blocks. Check it in the snapshot and the drive; drop it for reorder cards if it reads as noise.
  - Apply note (review P10): a tab on the previous build draws each moved block as a tombstone row (`card.ts:295-310`, `entity.ts:104-108`) until reload. Accepted deploy skew; mention it in the commit.

## 5. Storybook

- [x] 5.1 Confirm the cases from 4.1 and 4.2 appear in `Components/EventFeed/Catalogue` (block domain) and `Components/EventFeed/Wording` with no story edit, since both render `EVENT_CASES`; verify in the running Storybook that each reads "reordered the blocks in" its area, in en and de, for `person=self` and other, and that the Wording card names the area (`Steinbruch`), not a placeholder
- [x] 5.2 Add a reorder fixture to `src/lib/components/EventFeed/fixtures.ts` (an area `update` with the reorder metadata constant from 1.2 and three per-block `order:<id>` changes, built with the existing `line.fixture` helpers) and `Block reorder` and `Block reorder (top-level area)` stories to `EventCard.stories.svelte`; verify both render the reorder headline with no positions
  - No separate fixture: `Block reorder` picks the reorder from `sampleWeek` (5.3, BLOCK-07a's rows restaged by another member) and `Block reorder (top-level area)` reads BLOCK-07b from `EVENT_CASES`, as `Import batch` does. `New area` now also matches `verb === 'create'`.
- [x] 5.3 Add the reorder to `sampleWeek` so `EventFeed.stories.svelte` (`Sample week`, `Mixed density`) shows it beside the other edits, timed so it does not land in an existing burst; verify the reorder card renders, and that every other card in those stories is unchanged (compare story fingerprints before and after, as for a refactor)
  - Compared as data, not pixels: `sampleWeekViews`, `feedDensityViews` and the unresolved week, before and after. One card added; the rest differ only in the serial `eventId` of the six later cards.

## 6. Verification sweep

- [x] 6.1 Over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run --project server` and `--project browser` for the event module, then `./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json`; all clean
- [x] 6.2 `npm run lint:unused`, `npm run lint:duplication`, `npm run lint:health`; no new findings
- [x] 6.3 On a throwaway stack, drive `/areas/:id/blocks/order` at 375x667 and 1280x800 on the Zero build: drag and save, then sort by distance and save; confirm the feed card reads "reordered the blocks in <area>" with no positions, a moved block's page lists the event, a save without moving adds nothing, and a rename followed by a reorder shows as two events in the area's log
  - Driven in Firefox (the Chrome DevTools browser was held by another session) on a throwaway Postgres, zero-cache and app; the drag by keyboard (Space, arrows, Space), since svelte-dnd-action ignores synthetic HTML5 drag. Feed text read at DOM level: that window leaves fade-ins at opacity 0. 375x667: drag, save, feed card, block history; 1280x800: sort by distance, save, folded into the open event (rows for unmoved blocks dropped), card as the actor and as a region_user.
- [x] 6.4 Repeat the drag-and-save drive on the PowerSync build (`PUBLIC_SYNC_ENGINE=powersync`) and confirm the same card and the moved block's log
  - At 375x667 against a throwaway PowerSync service (1.27.2): the save posted through the PowerSync build, the client polled `checkpoint-request`, and the feed card and the moved block's history showed the reorder.
