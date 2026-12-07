# Plan review

Status: clean (after round 4: the design.md rollback paragraph changed for the client `known` subtraction and tasks.md gained the agreed test seams; the user accepted both without a further round)

## Rounds

- Round 1: snapshot `e778db59`. Reviewers: reader, grounding, security. Not clean: 1 blocker, 6 major.
- Round 2: snapshot `90414b49`. Security clean; grounding 1 major (P26); reader 1 blocker, 2 major. Not clean.
- Round 3: snapshot `634819a9`. Security clean; grounding 1 blocker (P32), 1 major (P33); reader 1 blocker (P33), 1 major (P34). Not clean. Cap reached; fixes below unreviewed.
- Round 4 (requested by the user, topo fixes only): snapshot `57d52fb1`. Reader, grounding. P32 to P35 confirmed. Only finding above apply-note is P36 (major, on round 3's topo fix, implementation-level): convergence stop, written as an apply note. Clean.

## Paraphrases (round 1, reader)

**What this proposes.** In the PowerSync build, five guidebook edits join the device queue: `areas.update`,
`blocks.update`, `blocks.setLocation`, `routes.update` and `topos.saveLines`. Each shows at once on the device, marks
the row with a local `pending` column and uploads later, in order. Every edit, online too and in both builds, gets an
optional `was` arg. The server writes only the fields named in `was`, refuses the whole edit when another member
changed one of those fields, and answers "applied" when the stored value already equals the new one (a late resend).
Edits of one entity chain through a subject key: a refusal refuses the later edits of that entity unsent. Edit forms
then wait for the server's copy, and refusal notices name what they were about.

**How the existing system works, per this plan.** `queue.ts` and `queueable.ts` hold queue entries for ascents,
emoji, comments and read marks. Each entry writes its optimistic rows in the same transaction as the intent.
`uploadData` sends intents in order to `/api/sync/mutate`, and write ids stop a resend from applying twice for 30
days (`applied_writes`). Refusals are kept in `write_outcomes` and shown by `WriteOutcomes.svelte` until dismissed.
They cascade only through rows made on the device (`queued_rows`, keyed by device uuid). The five handlers run as the
caller behind `requireRow` gates. Route, block and topo saves carry `known` fingerprints, and history is written
through `createUpdateEvent`.

## Claims (round 1, grounding)

All claims about existing code hold except: "mappers ignore `pending`, as for ascents" (contradicted, #P1);
`routes_kind` (missing, #P9); the offline grade shows on the device (not addressed, #P4); D7 drawing gate (partly
done already, #P12); PowerSync docs section name (not found, #P15).

## Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P1 | grounding, reader | design.md Risks, tasks.md 3.2 | blocker | `pending` must reach area/block/route DTOs and pages; mappers do not ignore it (`ascent/mapper.ts:58`) | fixed | D5 rewritten; tasks 4.1, 4.2; x-paths |
| P2 | grounding, reader | design.md D4 | major | newest-edit restore breaks `Refusal.id` as key, restore and dismiss | fixed | `id` stays root, `args` from newest; task 4.4 incl. dismiss |
| P3 | grounding, reader | design.md D4, spec waiting req | major | `queued_rows` emptied before the server copy arrives, gate opens early | fixed | gate on `pending` and no queued intent of the subject; spec req reworded; task 4.7 |
| P4 | grounding | design.md D3, spec "A grade fixed at the crag" | major | offline grade invisible: screens show `user_grade_fk`, recomputed only on the server | fixed | user decided: narrow the spec, as for offline ascents; D3, spec scenario, proposal |
| P5 | reader | spec:81-83, design D2 | major | topo `known` misses a redrawn line; spec promises refusal | fixed | D2: topo `was` fingerprint with paths; spec scenario; tasks 1.6, 2.4 |
| P6 | reader | proposal.md:17-19, D1 | major | an online conflict has no way out, form seeds once | fixed | D1 "online conflict has a way out"; spec scenario; task 2.5; proposal bullet |
| P7 | security | design.md:46-48, tasks 1.1-1.4 | major | `was` unshaped lets it name `blockId`/`parentFk` and reparent around `*.move` | fixed | D1: strictObject of editable fields, after the gate; tasks 1.2-1.5 test forged keys |
| P8 | security | design.md:51 | apply-note | tag diff must keep `allowedTags` | fixed | D1 and task 1.4 |
| P9 | grounding, reader | design.md:128 | apply-note | `routes_kind` does not exist | fixed | D6 reuses `common_*`, `areaTypeLabel`; task 4.5 |
| P10 | grounding, reader | design.md D1, Risks | apply-note | `changed()` already normalises; client must share it (trailing newline) | fixed | task 1.1, 2.1 |
| P11 | security | design.md:46 | apply-note | mentions notified from an unwritten stale description | fixed | D1 and task 1.3 |
| P12 | grounding | design.md D7, task 4.5 | apply-note | overlay already hidden; name what remains | fixed | D7, task 4.8 |
| P13 | grounding | D3 setLocation restore | apply-note | restore must seed the move step's pin picker | fixed | D3, task 4.6 |
| P14 | grounding | D2, task 1.4 | apply-note | setLocation args have no `estimated`; compare lat/long | fixed | D2, task 1.5 |
| P15 | grounding | design.md:123 | nit | docs section "Write Path Concepts" not found | fixed | quote instead |
| P16 | grounding | tasks.md 3.7 | apply-note | refusal revert test needs `queue.local.server.test.ts` and its flag | fixed | task 3.8 |
| P17 | grounding | tasks.md 1.7 | nit | `npm run check` breaks a dev server | fixed | svelte-check in 1.8 |
| P18 | grounding | proposal.md:27 | apply-note | "every queued write kind" but emoji/read marks get no describe | fixed | proposal and D6 |
| P19 | grounding, reader | CONTEXT.md, main spec | apply-note | intent/refusal entries and two main requirements need the subject exception | apply-note | task 3.2 and its apply note |
| P20 | reader | design.md D3 | apply-note | topo reopen needs `?topo=`; `?restore=` appended literally | fixed | D3, tasks 3.7, 4.4 |
| P21 | reader | D3, tasks 3.4-3.6 | apply-note | device ids for geolocations, link and topo rows | fixed | D3, tasks 3.5-3.7 |
| P22 | reader | .openspec.yaml | apply-note | x-paths miss pages, BlockEditor, schema.ts, stage, AGENTS.md, CONTEXT.md | fixed | x-paths extended |
| P23 | reader | spec:88 | apply-note | grades shown in the reader's scale | fixed | D6, task 1.8 |
| P24 | reader | D3, offline-writes delta:46 | apply-note | setLocation and saveLines set no mark | fixed | D3: setLocation sets the block's `pending`; topo lines no mark |
| P25 | reader | design.md:25 | nit | cites an uncommitted local report | fixed | citation removed |
| P26 | grounding, reader | design.md D3/D4, task 4.7 | major | topo editor has no waiting signal: topos get no `pending` (reopens P3 for topos) | fixed | `pending` on `topos`; D3, D4, D5; tasks 3.3, 3.7, 4.7 |
| P27 | reader | design.md D3, spec restore req, task 4.6 | blocker | restore takes all fields from refused args and reverts the other member's untouched changes | fixed | restore lays only the group's changes on the device row; spec scenario "A restored edit keeps the other member's changes"; task 4.6 |
| P28 | reader | design.md D2, tasks 1.6, 2.4 | major | topo path fingerprint has no canonical form; editor re-serialises points | fixed | both sides hash stored path text; shared fixture; AGENTS.md and fingerprint.ts comment in 3.2 |
| P29 | reader | design.md D4 gate | apply-note | gate closes for an offline visit after an upload | fixed | gate holds only while online (D4, spec, task 4.7) |
| P30 | grounding | design.md Risks, task 3.3 | nit | parity.test.ts has no `pending` allowance; `toMatchObject` ignores it | fixed | wording |
| P31 | grounding | tasks.md 1.1 | apply-note | name `changed()` target; `guidebookPlan.ts` imports it | fixed | task 1.1 names the path and importers; x-paths |
| P32 | grounding, reader | design.md D2, task 2.4 | blocker | the topo editor holds parsed points only; it has no stored `path` text to hash (reopens P28) | fixed | `TopoLine` gains `path` (task 2.4); editor basis and `visible()` set; rebase after save (task 2.5) |
| P33 | grounding, reader | design.md D3, task 4.6, spec:129 | blocker | a topo restore cannot tell which lines are its own; the payload is the whole set (P27 for topos) | fixed | optional `touched` route ids (D2, task 1.6, 2.5); restore lays on `touched` only; test in 4.6 |
| P34 | reader | design.md D4 | major | an offline edit after a refused upload is not cascaded: `queued_rows` is emptied per pass | fixed | D4 describes the actual behaviour (sent alone, the value compare refuses only a clash); test in 4.7 |
| P35 | reader | tasks.md 2.4 | apply-note | rebase `was` on sent text after save; both sides apply `visible()` | fixed | D2, task 2.5 |
| P36 | reader | design.md:95-97, task 2.5 | major | `touched` by sent-vs-stored text counts every non-canonical untouched line; a restore would revert a redraw | apply-note | convergence stop: task 2.5 apply note (signature-based `touched`, fixture line) |
| P37 | reader | design.md:129, task 4.6 | apply-note | the restore union must read every refused write of the group, not only the newest args | apply-note | task 4.6 apply note |
| P38 | grounding | design.md D4 | apply-note | `queued_rows` is emptied only when a pass completes | apply-note | task 4.7 apply note |
| P39 | reader | design.md D1 (outside scope, unranked) | apply-note | the online way out covers form fields only, not a topo lines conflict | apply-note | task 2.6 apply note |
