# Plan review: block-reorder-event

Status: clean (marked clean by the user without a fourth round, over these edits made after the clean round 3: Storybook task group 5; tests moved to three seams; subtraction pass resolved P12 as a bare constant, P14 and P15 by the digest carrying the change's object, and added `liveIdsIn` reuse as task 3.0)

## Rounds

- Round 1: snapshot `b4a9ad9891947d912bec53a7d8922b9873d37452`, reviewers reader, grounding, security. 2 decisions, 7 findings.
- Round 2: snapshot `23242f41b091bdf936a25a761ff6945686597baf`, reviewers reader (fresh), grounding, security.
- Round 3: snapshot `47cc8cfc1e81bc712e2e89753cc23d552bed78ea`, reviewers reader (fresh), grounding, security. Clean by convergence: the one major (P14) sits on the P9 fix and is implementation-level.

## Paraphrases

Round 1 (reader), verbatim:

**What this proposes.** Saving a new block order at /areas/:id/blocks/order (drag or "sort by distance") records one
area `update` event carrying a single `blockOrder` change row whose old/new values are the area's live block ids,
comma-joined, before and after. The write is one `createUpdateEvent` call in `reorderBlocksRow`, in the same
transaction; a `VERBS` entry with no `field` (headline only, no chips) and one message key
`event_areaUpdatedBlockOrder` (en+de) are added; case BLOCK-07a flips from silent to recorded. No schema, mutator,
args or URL change.

**How the existing system works, per this plan.** `blocks.reorder` runs `reorderBlocksRow` under `asCaller`; the
handler loads the area's live blocks in stored order and renumbers the whole area, writing no event. Area field edits
go through `createUpdateEvent`, which diffs two objects, writes nothing when nothing moved, and otherwise
`insertEvent` + `writeChanges` fold into an open event (same actor, object, region, metadata within 15 min), keep
each column's first oldValue, and delete the event when every column is back where it started and no one responded.
Headlines come from the `VERBS` catalogue keyed by (objectType, verb, column); feed, burst cards and the guidebook-edit
notification already treat area `update` events as field edits.

Ruling on the paraphrases: both match the plan as written. The plan itself is what the findings below dispute.

## Claims

Grounding round 1: 21 of 25 claims hold. Contradicted: #22 (a folded reorder plus rename shows one card with two
change rows). Missing: #23 (the existing reorder shape at `schema.ts:1695-1697`), #24 (decisions D6/D8/D9 not in any
artifact).

## Findings

| #   | raised by         | file:line                      | severity   | claim                                                                                                                                                                                                       | status     | reason/evidence                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --- | ----------------- | ------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | grounding         | design.md:7-20, 52-56          | blocker    | The schema already defines a reorder shape (area `update`, one change row per moved block with its object column set) and readers use it; the plan builds a different one and leaves them dead              | fixed      | User chose per-block rows; design D1/D2 write the reserved shape. Holds: `schema.ts:1695-1697`, `event/queries.ts:212-227` (block log finds an event through `changes.<column>`), `event/line.ts:35-37,115-118` (a change names its own object), fixture `powersync/syncFlags.server.test.ts:602-606` (`order:<blockId>`). No production writer exists. Adopting it changes D6 and needs `writeChanges` to set a change's object column; for the user |
| P2  | reader, grounding | design.md:72-73, spec.md:60-77 | blocker    | A reorder folded with another area edit (or into the area's `create`) disappears: two lines make an `entity` card with the generic `event_groupEdits` headline and a field-less `blockOrder` row is dropped | fixed      | User chose: reorders fold only with reorders. Design D3 (metadata kind), D4 (one entry, parent subject), spec "Rename then reorder". Holds: `card.ts:401-403`, `cardView.ts:332,533,633-645`, `change.ts:158-162`, `event.server.ts:128-129`; digest headline from first change row (`digestRun.server.ts:118-120`). Fix depends on P1 and on whether a reorder may fold with other edits (D6); for the user                                          |
| P3  | reader, grounding | design.md:50,61,67-68          | apply-note | Design cites "decisions D6/D8/D9" from a file outside the change; AGENTS.md forbids referencing a "Decision N"                                                                                              | fixed      | Reasons written into design D1, D3, D4; no Decision N references remain                                                                                                                                                                                                                                                                                                                                                                               |
| P4  | reader            | proposal.md:25, design.md:77   | apply-note | The old tab's generic headline comes from `DEGRADED['area:update']` (`verbs.ts:504-505`), not `change.ts:160`, which only drops the change view                                                             | fixed      | design.md Risks cites `DEGRADED['block:update']` (`verbs.ts:508`)                                                                                                                                                                                                                                                                                                                                                                                     |
| P5  | reader            | spec.md:42-56, design.md:52-56 | apply-note | With a whole-area id string, a block added or deleted between two folded reorders means an undo never matches, and an add alone reads as a reorder                                                          | fixed      | Per-block rows; spec "Block added between two reorders", task 3.4                                                                                                                                                                                                                                                                                                                                                                                     |
| P6  | reader            | spec.md:63-66                  | apply-note | "Subscriber is told" has no automated test, only the drive in 4.3                                                                                                                                           | fixed      | Task 3.6                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| P7  | grounding         | spec.md:12,19                  | apply-note | A reorder within 15 min of the same person creating the area folds into the `create` event, and an undo then keeps it                                                                                       | apply-note | Metadata scope stops the join; apply note under task 3.4 asserts it                                                                                                                                                                                                                                                                                                                                                                                   |

| P8 | grounding, reader | design.md:79-84, tasks.md:11-12 | blocker | `names: 'parent'` names the area's parent, not the area: a line's parent is the event's parent; top-level area gives no subject and a generic headline | fixed | Holds: `line.ts:122-123`, `mapper.ts:167`. Design D4: a line whose change names its own object takes the event's object as parent; new task 1.3, render cases 4.1 for top-level and nested areas |
| P9 | security, reader, grounding | spec.md:83-90, tasks.md:22 | major | Push digest builds its line without the change object, looks up `area:update:order:<id>` and says "edited North" | fixed | Holds: `digestRun.server.ts:118-120`, `digest.server.ts:253-262`. Design D4: `verbId` normalises `order:<id>` for area too, second entry for `area:update:order`; task 2.2, task 3.6 asserts the key |
| P10 | grounding | design.md:100-102 | apply-note | Old tabs draw moved blocks as tombstone rows | apply-note | Holds (`card.ts:295-310`, `entity.ts:104-108`); note under task 4.2 |
| P11 | grounding | spec.md:91-94 | apply-note | Reorder card gains an "n edits" sub line | apply-note | Holds (`cardView.ts:713-716`); note under task 4.2 |
| P12 | reader | design.md:69-70, tasks.md:6 | apply-note | Nothing reads the decoded `blockOrder` kind | apply-note | Holds partly: it keeps the marker from decoding as `text`; note under task 1.2 |
| P13 | security | design.md:62-65 | apply-note | `EventChange.object` is not RLS-checked against the region; callers must pass stored ids | apply-note | Holds (`policy.ts:137-146`); note under task 1.1 |

| P14 | reader, grounding | design.md:86-89, tasks.md:14,31 | major | No case reaches the digest-only `area:update:order` entry; `coverage.test.ts:155-173` goes red | apply-note | Holds. Converged: on the P9 fix, fixable in apply without changing spec or approach; note under task 2.2 |
| P15 | grounding | tasks.md:15 | apply-note | Keying the subject rule on the column would name the wrong area in the digest | apply-note | Holds; note under task 2.3 |
| P16 | reader | tasks.md:30-31 | apply-note | New render cases need ids and `writer`; "no other snapshot changed" means pre-existing cases | apply-note | Holds; note under task 4.1 |

Security round 3: clean. Grounding round 3: P1-P9 confirmed. Reader round 3: P1-P6, P8 confirmed; P9 mechanism holds.
Round 3: 0 decisions, 3 findings, 0 fixed, 3 apply-notes, 0 rejected.

Security round 1: clean (no findings). Security round 2: no security findings; raised P9 and P13.
Round 2: 0 decisions, 6 findings, 2 fixed, 4 apply-notes, 0 rejected. P1-P7 confirmed by grounding and reader.
