# Review: changed-fields-saves

Status: clean

## Rounds

- Round 1: snapshot `b4f77bf8356d6f8239724dc9534f0e2745513bbc`, reviewers reader, grounding, security (opus). Not clean:
  2 blockers (one issue), 7 major.
- Round 2: snapshot `3dcf10f62ecb7bf54e87f42712d4537dee4b2c2f`, reader (fresh), grounding and security (resumed). Not
  clean: 1 blocker (P24), P7 and P8 reopened; security clean.
- Round 3: snapshot `9ffa8acb3830545102f4348967874c8feb3958c1`, reader (fresh), grounding and security (resumed). Not
  clean: P24 reopened as blocker (P27), P7 reopened (P28); reader and security found no blocker or major. Cap of 3
  rounds reached; owner asked for one more round.
- Round 4: snapshot `f6373e4cb6f500539bad7b501994985a558bce91`, reader (fresh), grounding (resumed). Not clean:
  P27 reopened as blocker (P32), the third round on the rollback paragraph (churn). P28 to P31 confirmed.
  Owner resolved the churn by dropping the revert promise (forward fix only); review marked clean.

## Paraphrases

Round 1 (reader), What this proposes: Every edit write in grnyte sends `was` (the values it replaces) and the server
writes only those values. The change extends this to the region name (field conflict), map layers (one layer per save,
with a server duplicate check) and topo lines (only the touched routes' lines, each with its stored path), makes `was`
required on all edits, moves, merges and reorders, and deletes the `known` fingerprints, the `knownTopoLines` count and
four `*Stale` messages. It also makes a topo photo delete queueable offline (no Undo, idempotent) and renames
refused-edit "clash" to "conflict".

Round 1 (reader), How the existing system works, per this plan: Area, block, route and ascent edits already send
changed fields with an optional `was` and are refused per field through `fieldEdit`; without `was` the handlers fall
back to `was ?? stored` or a `known` fingerprint. The region name is written unchecked, map layers replace the whole
list behind `mapLayersFingerprint`, and `topos.saveLines` replaces all visible lines of a photo, refused when a hash of
the whole set changed. Moves, merges and reorders carry an optional `was`; route move/merge also carry a
`knownTopoLines` count. `topos.delete` is online only and 404s on a missing topo.

## Claim table

Round 1 (grounding): every cited code claim holds, except: `removes` on the topo's subject key drops later line saves
(contradicted, #P1); `regions.update` passes a refuse callback (missing, #P13); line ranges `edit.server.ts:155-179`
(is 155-175) and `:139` (is :140) (#P17).

## Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P1 | reader, grounding | design.md:128-132, offline-writes delta, tasks.md:90-92 | blocker | No queue rule drops line saves behind a topo delete; `removes` only drops creates (`queue.ts:298-331,356-363`), subject intents go to `sendEdit` (`queue.ts:292`); spec and design disagree on before/after | fixed | Design 6 now declares no subject/removes; earlier line saves are sent first, in order; spec and task 7.2 rewritten |
| P2 | security, reader | design.md:88 | major | `layer` must parse through `mapLayerSchema`, `was` through the stored shape | fixed | Design 4 and task 5.2 (forged-address test, invalid stored layer removable) |
| P3 | reader | design.md:93-94 | major | Resend rule ambiguous for a remove | fixed | Design 4 table keyed on `mapLayerKey(was)` |
| P4 | reader, grounding | region-layers delta :88-93 | major | `hiddenInvalid` refusal in `LayerForm.svelte:155-157,173` not removed by any task; no page tests to verify | fixed | Design 4 drops it; task 5.3 verifies by e2e and driving |
| P5 | reader | design.md:103-104 | major | Another admin's address change shows Theirs "removed"; Mine re-adds the old address beside the new | fixed | Owner decided (a): Theirs reads "Removed or address changed", Mine adds the layer back as its own entry; design 4, offline-edits delta, task 5.4 |
| P6 | reader | e2e/form-seeding.spec.ts:164-198 | major | e2e asserts `known` and `mapLayers[n].*`; no task updates e2e or runs it | fixed | Task 5.3 updates it; 9.1 runs `npm run test:e2e` |
| P7 | grounding, reader | queueable.contract.json | major | Stored shapes for reshaped/new queueable mutators not in any task | fixed | Design 6 and tasks 3.2, 3.3, 3.4, 6.3, 7.2 (round 2 reopened: `areas.merge[1]`, `blocks.merge[2]` added to 3.2) |
| P8 | grounding, reader | tasks.md:6,18 | major | Rename greps cannot pass as ordered; `store.svelte.ts:178`, `event.server.test.ts:88` missing | fixed | Tasks 1.1, 1.2, 1.4 and design 1 (round 2 reopened: 1.1's grep filters the kept `Name clashes` comment) |
| P9 | security | design.md:109-112 | apply-note | `line.path` keeps the path pattern | fixed | Written into design 5 alongside the P1/P3 edits |
| P10 | security | design.md:91-98 | apply-note | `canEditRegion` before the lock | fixed | Design 4 |
| P11 | reader | design.md:74 | apply-note | `was.name` must be optional (`wasOf` returns `{}`) | fixed | Design 3 |
| P12 | reader | LayerForm.svelte:67 | apply-note | `seedFollowingRows` key needs a replacement | fixed | Design 4, task 5.3 |
| P13 | reader, grounding | region/mutators.server.ts:98-103 | apply-note | No `refuseWithField` passed today | fixed | Design 3, task 5.2, Impact |
| P14 | reader | design.md:74-77 | apply-note | Region name read without a row lock | fixed | Design 3 (`for update`) |
| P15 | reader | design.md:96 | apply-note | Duplicate refusal must land on the address field | fixed | Design 4 |
| P16 | reader | design.md:115 | apply-note | Erase of a route soft-deleted meanwhile would 400 | fixed | Design 5: answered as done |
| P17 | grounding | design.md:24,77 | nit | Line numbers off | fixed | 155-175, :140 |
| P18 | grounding | design 5, tasks 6.2 | apply-note | `EditorSave`, `keyedBy*`, page refusal parse; keep rebase after a `lines` conflict | fixed | Design 5, task 6.2 |
| P19 | reader | AGENTS.md, CONTEXT.md | apply-note | Queue lists omit photo deletes | fixed | Design 7, task 8.1 |
| P20 | reader | design.md:160 | nit | Rollback note ignores new-shape intents | fixed | Migration plan |
| P21 | reader, grounding | proposal.md:57, mutations delta | nit | "Stale lists" name kept for a non-refusal | fixed | Proposal explains; OpenSpec refuses dropping a scenario from a MODIFIED block |
| P22 | reader | offline-edits delta :32 | nit | "queued edit … map layer": layers never queue | fixed | Removed |
| P23 | reader | .openspec.yaml | nit | x-paths incomplete | fixed | Added |
| P24 | reader | design.md:192-193 | blocker | Rollback note says new-shape intents are refused by old handlers; most apply (old `was` optional) | fixed | Migration plan names the two shapes that are refused |
| P25 | grounding, reader | design.md:88-90,114-115 | apply-note | `layer` parses a form-shaped input; duplicate refusal path is `layer.url` | apply-note | Task 5.2 apply note; design path corrected |
| P26 | reader | design.md:121-122 | apply-note | `sameLayer` is a comparator; the seed key needs text | apply-note | Task 5.1 apply note |
| P27 | grounding | design.md:195-197 | blocker | P24 reopened: after a revert the old client's `topoLinesQueue.refersTo` reads `args.lines` (`topo/queue.ts:72`) and throws on a `changes` intent, stalling the queue (`queue.ts:276,334-344`) | fixed | Migration plan names the hazard and keeps a tolerant `refersTo` in any rollback |
| P28 | grounding | tasks.md 3.2 | major | P7 reopened: `routes.merge[1]` has no `was`; 3.2's contract check fails until 3.4 | fixed | 3.2 covers `routes.merge` |
| P29 | reader | offline-edits delta :181-182 | apply-note | "Removed or address changed" unscoped; a remove of such a layer answers applied | fixed | Scoped to editing a layer |
| P30 | reader | design.md:124-127 | apply-note | Mine re-adds a duplicate when both admins moved to the same address | apply-note | Task 5.3 apply note |
| P31 | reader | tasks.md 2.2, 2.3 | apply-note | Contract `known` on `routes.update`/`blocks.update` only replaced in 3.4 | fixed | Moved into 2.2 and 2.3 |
| P32 | grounding, reader | design.md:195-199 | blocker | P27 reopened: after a revert the old topo edit page restores a refused `changes`-shaped line save through `keyedByNid` and throws (`topos/edit/+page.svelte:155-187`, `topo/fingerprint.ts:34`); old server refuses that shape | fixed | Owner decided: forward fix only; the migration plan no longer promises a safe revert (P20, P24, P27 superseded) |
| P33 | reader | design.md:114 | apply-note | Order of duplicate check vs decision table unstated; P30 case would hit the duplicate first | fixed | Duplicate check runs after the table, only for saves that write |

Note: P9 to P16 and P18 are apply-notes written into the design, not tasks.md, because they sit in the same
paragraphs the blocker and majors rewrote.

After the clean review, tasks.md gained apply notes (code subtractions) and a test-seams preamble the owner confirmed.
Neither changes spec behaviour, the approach or the task breakdown, so the status stays clean.
