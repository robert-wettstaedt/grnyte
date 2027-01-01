Status: clean

## Round 1

Snapshot: 1bf938ec005c8e17dc029c0f1512657c46e5be15

Reader's paraphrase, "What this proposes": Nine queue entries (create, delete and restore, each for areas, blocks and routes) move from `apps/web` to `packages/shared` and join `sharedQueueable`. The native app's `nativeQueueable` spreads that list, so the app can then queue these writes offline. The args schemas and small helpers they use (`rowId`, `deviceUuid`, `areaToken`/`areaIdsOf`, `areaChain`) move with them, and web importers are repointed. Names, args, optimistic rows and server behaviour stay the same. No native screen uses the entries yet, and moves, merges, reorders, the pin and topo writes wait for a later change.

Reader's paraphrase, "How the existing system works": A mutator is queued on the device when its name has an entry in the list the app hands to the queue: `queueable` on the web, `nativeQueueable` in the native app. An entry writes the optimistic row and tells the queue what the write creates, needs, removes or restores, and how a refusal is described and reopened. The queue, its drain and the generic `createEntry`, `deleteEntry` and `restoreEntry` are already shared, as are the 13 entries both apps use; the web adds 20 of its own. A contract test holds that the stored arg shapes cover exactly the names in both lists. The edit entries were moved to shared the same way before.

Claims: 24 checked by grounding, all hold, none contradicted or missing.

| id | raised by | where | severity | claim | status | ruling |
| --- | --- | --- | --- | --- | --- | --- |
| #P1 | reader | design.md Verification, tasks 4.1, spec scenario | blocker | A delete with its restore queued behind it is never sent, so the probe and the scenario prove neither on the server | fixed | Holds (`cancelledUnsent`, queue.ts). Three steps checked apart, on an area with blocks; two scenarios in place of one |
| #P2 | grounding | design.md 1, tasks 1.1 | apply-note | The `deviceUuid` re-export has no importer left | apply-note | Only `rowId` is re-exported |
| #P3 | grounding | tasks 3.1 to 3.3 | apply-note | Not green one by one | apply-note | Note under 3.3 |
| #P4 | reader | design.md, proposal.md | apply-note | "Sibling change" and "follow-up issue" have no number | apply-note | Issues 1992 and 2013 named |
| #P5 | reader | design.md 2 | apply-note | The href test exists already | apply-note | Named; seen red once |
| #P6 | reader | design.md 1 | apply-note | A second exported `areaChain` must stay | apply-note | Note in design and under 1.3 |

## Round 2

Snapshot: 4db155643196a438f26bb7510da56b9ebc729594

Reader's paraphrase, "What this proposes": Nine queue entries (create, delete and restore, each for areas, blocks and routes) move from `apps/web` to `packages/shared` and join `sharedQueueable`, which the native app's `nativeQueueable` spreads. The native app can then queue these writes offline with no change under `apps/native`. Their create schemas and helpers (`rowId`, `deviceUuid`, `areaToken`, `areaIdsOf`, `areaChain`) move too, and web importers are repointed. Mutator names, args, optimistic rows and server behaviour stay the same; only the refused block's query string is spelled without `URLSearchParams`. No native screen uses the entries yet. Moves, merges, reorders, the pin and topo writes are issue 2013, and the direct save is issue 1992.

Reader's paraphrase, "How the existing system works": A mutator is queued on the device when its name has an entry in the list the app hands to the queue: `queueable` on the web, `nativeQueueable` in the native app. An entry writes the optimistic row and says how a refusal is described and reopened. The queue, its drain and `createEntry`, `deleteEntry` and `restoreEntry` are already shared, as are 13 entries; the web adds 20 of its own. A delete whose restore is queued behind it is never sent, so each has to upload separately to be proven on the server. A contract test holds that the stored arg shapes cover exactly the names in both lists.

Claims in the diff: 7 checked by grounding, all hold, two with a condition (#P7, #P8). #P1 confirmed fixed by both.

| id | raised by | where | severity | claim | status | ruling |
| --- | --- | --- | --- | --- | --- | --- |
| #P7 | grounding, reader | spec scenario "A deleted area restored" | major | The device brings back only what its own delete kept, for a day | apply-note | Convergence stop: sits on #P1's fix, approach and tasks unchanged. The WHEN is narrowed as both reviewers proposed |
| #P8 | grounding | design.md Verification | apply-note | A delete already tried is still sent | apply-note | Wording corrected |
| #P9 | grounding, reader | design.md Verification, tasks 4.1 | apply-note | The probe must name the area by uuid | apply-note | Named in the step and under 4.1 |

Clean by the convergence stop on 2027-01-01.
