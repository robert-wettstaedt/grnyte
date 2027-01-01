Status: clean

## Round 1

Snapshot: 1488d590aee9ea4ac63ab566bfd67dac2c01c2de

Reader's paraphrase, "What this proposes": Eight queue entries (move and merge for areas, blocks and routes, plus the block order and a block's location) move from `apps/web` to `packages/shared` and join `sharedQueueable`. The native app's `nativeQueueable` spreads that list, so it can queue these writes offline with no change under `apps/native`. The device writes, args schemas, merge field rules and two block-order helpers they use move with them, and web importers are repointed. Mutator names, args, optimistic rows and server behaviour stay the same. No native screen uses the entries yet (issues 1995 and 2002), and the three topo writes stay in the web list (issue 2017).

Reader's paraphrase, "How the existing system works": A mutator is queued on the device when its name has an entry in the list the app hands to the queue: `queueable` in the PWA, `nativeQueueable` in the native app. An entry writes the optimistic row and says how a refusal is described and reopened. The queue, its drain and the builders `moveEntry`, `mergeEntry` and `editEntry` are already shared, as are 22 entries; the PWA adds 11 of its own. Web tests hold the device's moves and merges to the server's handlers. A contract test holds that the stored arg shapes cover exactly the names in both lists.

Claims: 29 checked by grounding, 28 hold, one missing (#P2, #P3), none contradicted.

| id | raised by | where | severity | claim | status | ruling |
| --- | --- | --- | --- | --- | --- | --- |
| #P1 | reader, grounding | proposal Non-goals, design.md Verification step 2, tasks 4.1 | major | `routes.move`, `routes.merge` and `blocks.reorder` need a fingerprint whose builder stays in the web, so the probe's route merge is refused | fixed | Holds (`merge.server.ts:46`). The builders are a named non-goal that comes with the forms; the probe and the scenario merge two blocks, which prove no fingerprint |
| #P2 | grounding, reader | tasks 1.2, 4.2, x-paths | major | The moved `fields.ts` has an entry in the health baseline, outside `x-paths` | fixed | Holds. Baseline in `x-paths`, note under 1.2 |
| #P3 | grounding, reader | x-paths, tasks 2.1 | apply-note | `blocks/[id]/edit/page.svelte.test.ts` imports a moved schema | apply-note | Path added, note under 2.1 |
| #P4 | grounding, reader | design.md 1 | apply-note | `CONTEXT.md` and the web `AGENTS.md` point to the web `order.ts` for the slot rules; `CONTEXT.md` says what the web list adds | apply-note | One line in the web `order.ts`; `CONTEXT.md` in `x-paths` and in 3.3 |
| #P5 | reader | spec, proposal | nit | "Pin" is the map marker; the main spec says "a block's location" | fixed | Reworded |

## Round 2

Snapshot: 49d0aea6ac9d9be57d1652b00da4f0e1624315a5

Reader's paraphrase, "What this proposes": Eight queue entries (move and merge for areas, blocks and routes, plus an area's block order and a block's location) move from `apps/web` to `packages/shared` and join `sharedQueueable`. `nativeQueueable` spreads that list, so the native app can queue these writes with no change under `apps/native`. The device writes, args schemas, merge field rules and two block-order helpers move with them, and the web importers are repointed. Mutator names, args, optimistic rows and server behaviour stay as they are. The native forms, the fingerprint builders they need and the three topo writes are left to later issues.

Reader's paraphrase, "How the existing system works": A mutator is queued when its name has an entry in the list the app hands to the queue: `queueable` in the PWA, `nativeQueueable` in the native app. An entry applies the optimistic rows on the device and says how a refusal is described and reopened; the queue then sends the write to the server's handler. The queue, its drain and the builders `moveEntry`, `mergeEntry` and `editEntry` are already shared, as are 22 entries; the PWA adds 11 of its own. Web server tests hold the device's moves and merges to the server's handlers, and a contract test holds the stored arg shapes to the names in both lists.

Claims in the diff: 15 checked by grounding, 14 hold, one with a condition (#P6). #P2 and #P5 confirmed fixed by both.

| id | raised by | where | severity | claim | status | ruling |
| --- | --- | --- | --- | --- | --- | --- |
| #P6 | reader, grounding | design.md Verification step 2, tasks 4.1 | major | A block merge with empty `values` is refused when both blocks hold a different name or a location each | apply-note | Convergence stop: sits on #P1's fix, approach and tasks unchanged. The probe answers each such field; note under 4.1 |
| #P7 | reader | proposal Non-goals | apply-note | `mergeArgs` also stays in the web | apply-note | Named |

Clean by the convergence stop on 2027-01-02.

## Subtract and test first

- Removable code in what the tasks touch: the three web `write/queue.ts` files and the eight lines of the web `queueable.ts` go; nothing else is left without a caller by the move.
- Tests first: no new behaviour, so no new test. The moved cases are seen red once at their new place (3.4), the contract test once (3.3).
