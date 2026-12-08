# Plan review

Status: clean (ascent revision round 4)

## Rounds

- Round 1: snapshot `e778db59`. Reviewers: reader, grounding, security. Not clean: 1 blocker, 6 major.
- Round 2: snapshot `90414b49`. Security clean; grounding 1 major (P26); reader 1 blocker, 2 major. Not clean.
- Round 3: snapshot `634819a9`. Security clean; grounding 1 blocker (P32), 1 major (P33); reader 1 blocker (P33), 1 major (P34). Not clean. Cap reached; fixes below unreviewed.
- Round 4 (requested by the user, topo fixes only): snapshot `57d52fb1`. Reader, grounding. P32 to P35 confirmed. Only finding above apply-note is P36 (major, on round 3's topo fix, implementation-level): convergence stop, written as an apply note. Clean.

- Revision round 1 (conflict viewer): base `70856cd4`, snapshot `5f564e61`. Reviewers: reader, grounding, security.
  Scope: the diff between them, or a blocker anywhere. Not clean: 2 blockers (P40, P41), 5 major (P42 to P46).
- Revision round 2: snapshot `5270da23`. Security clean (P40, P46 confirmed); grounding 1 blocker (P57), 1 major
  (P58); reader 2 major (P58, P59), P42 reopened as P58. Not clean.
- Revision round 3: snapshot `fa66319d`. Security clean; grounding 1 apply-note (P63); reader 1 apply-note (P63), 2 nits
  (P64, P65). P57 to P59 confirmed. Clean.

- Ascent revision: base `48c91bf9` (the plan as last reviewed clean, sections 1 to 6 applied). Scope: the diff
  from base, or a blocker anywhere.
- Ascent round 1: snapshot `05ee3dd9`. Reviewers: reader, grounding, security. Security 1 apply-note (P74); reader and
  grounding 1 blocker (P66), 4 major (P67 to P70). Not clean.
- Ascent round 2: snapshot `196281cb`. Security clean; reader and grounding 1 major (P76), 4 apply-notes, 1 nit.
  Not clean.
- Ascent round 3: snapshot `2ba6c63b`. Security and grounding clean; reader 1 major (P82), 1 apply-note (P83). Not
  clean.
- Ascent round 4: snapshot `a554bb9a`. Reader and grounding (security clean since round 2). P82 confirmed. Clean.
- After round 4: the section 7 seam list was confirmed for TDD (one red-green slice per task), which set the review
  stale; a prose-only edit, marked clean again without a round, as the user asked.

## Paraphrases (revision round 1, reader)

**What this proposes.** When the server refuses a guidebook edit (area, block, route, pin, topo lines) because
someone else changed the same field first, the refusal answer gains a list of the clashing fields: who changed each
and when. The entity's own edit form becomes the conflict viewer: a strip counts the clashes, each clashing field shows
a note (avatar, "X changed this while you were offline/editing", relative time) and a Mine | Theirs switch with Mine
preselected. Mine sends the field with `was` = the device's value; Theirs omits it from `was`. A pin or topo line shows
both versions, one solid and one dashed. A refused edit is kept with no time limit; the detail page shows an amber
review line, its Edit reopens the edit as a restore, and "Discard my edit" hides it at once and deletes it only when
the Undo toast closes.

**How the existing system works, per this plan.** Sections 1 to 5 already send `was`, and the handlers refuse a field
whose stored value differs from both `was` and the new value. Refusals reach the device's `write_outcomes` through
`/api/sync/mutate`; `WriteOutcomes.svelte` shows them with Open (`?restore=`) and Dismiss (`settle()`). Every write
logs per-column `changes` rows through `createUpdateEvent`, and the new read takes the author from there. `FieldWrapper`
already wraps every area, block and route field.

## Claims (revision round 1, grounding)

Hold: `FieldWrapper` wraps the form fields; `Avatar` has a deleted-user state; `settle()`; `queued_copy`;
`write_outcomes` edit rows never expire; `v1.contract.json` has no mutate entry; the detail pages and move step; the
`*_fieldChanged` hints; `motion`, `prefersStill`; Theirs dropping a field from `was`. Contradicted: `changes` has
`created_by` (P40); a topo clash can be named per line (P41). Missing: the hops that carry `conflicts` to the device
(P42). Partly: `notifyUndo` has no on-close hook (P53).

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
| P40 | security, reader, grounding | design.md D8, tasks 6.1 | blocker | `changes` has no `created_by`; object sits on the event; `changes.created_at` is the fold's first save | fixed | D8: `changes` joined to `events` (`actor_fk`, `events.created_at`), `at` null without a logged change; task 6.1 |
| P41 | grounding, reader | design.md D8, tasks 6.1, 6.4, spec "A redrawn line" | blocker | topo `was` is one hash; no per-line log; a line cannot be named | fixed | D8: optional `wasLines` for touched routes, refusal rule unchanged, author by diffing that topo's `topo` changes on the route; untouched-line refusal restores with no panel (new spec scenario); task 6.2 |
| P42 | reader, grounding | design.md D8, tasks 6.1 | major | no task carries `conflicts` from handler to form; every hop drops it | fixed (reopened as P58) | D8 "How it reaches the form" names each hop and the local `write_outcomes.conflicts` column; task 6.3 verified at seams 2 and 5 |
| P43 | reader | design.md D9, task 6.5 | major | refusal list loads async; the review line would insert above shown content | fixed | D9: refusals read gains an answered phase, page body waits for it; task 6.7, drive on a cold load in 6.10 |
| P44 | reader | spec "kept until resolved", D9, tasks 6.4/6.5 | major | topo and setLocation refusals and a `blocks.update` pin clash have no review line, Edit path or panel | fixed | D9: block page shows them, Review and Edit open `reopen`; pin panel shared by move step and BlockForm; spec scenario; tasks 6.6, 6.7 |
| P45 | grounding | tasks.md 6.5 | major | a page test is not an agreed seam | fixed | review line is a component at seam 8 (seam list amended); task 6.7 |
| P46 | security | design.md D8/D9, spec deleted-account scenario | major | a name kept in `write_outcomes` outlives the account's deletion, against the privacy page | fixed | D8: device keeps the user id, name resolved at render from synced user rows; spec scenario; task 6.4 test |
| P47 | reader | design.md D8 | apply-note | `FieldWrapper` cannot swap values; the form state must | fixed | D8 "The view"; task 6.4 |
| P48 | reader | design.md D8 | apply-note | Theirs has no value before the server's copy arrives | fixed | D8: Theirs disabled while `pending`; task 6.4 |
| P49 | reader, grounding | design.md D8, D9 | apply-note | reuse `SegmentedControl`, `notifyUndo`, `common_undo`; a "You" case; `slide` on the note, strip and review line | fixed | D8, D9, tasks 6.4, 6.8, 6.9 |
| P50 | reader, grounding | tasks.md 6.3 | apply-note | old tabs still get `*_fieldChanged` with `{value}`; keep the keys and `gradeName` | superseded | task 6.0: the keys never shipped, only `was` senders get them |
| P51 | reader, grounding | design.md D8 | apply-note | the canvas is not in the repo | fixed | D8 states the prose is the spec of record |
| P52 | grounding | tasks.md 6.6 | apply-note | `write_outcomes` is observable at seam 5, not in `WriteOutcomes` | fixed | task 6.8 verifies at seam 5 |
| P53 | grounding | design.md D9 | apply-note | `notifyUndo` has infinite duration and no on-close hook; `toast.ts` not in impact | fixed | D9, task 6.8, proposal impact |
| P54 | grounding | tasks.md 6.1 | apply-note | `fieldEdit` keeps only the first clash | fixed | D8, task 6.1 |
| P55 | grounding | design.md D9 | apply-note | `Refusal.subject` has no id; match by `subject(args)` | fixed | D9 |
| P56 | grounding | tasks.md 6.4 | apply-note | 6.4 bundles two UIs | fixed | split into 6.6 (panel) and 6.2 (topo server) |
| P57 | grounding | design.md D3, D8, D9, spec "A refused pin or topo save", task 6.6 | blocker | setLocation reopens `/blocks/<id>/edit` and restores through BlockForm's `restoredPin`, not the move step (`block/queue.ts:30`, `queue.edits.server.test.ts:231`) | fixed | D3, D8, D9, spec and 6.6 name the block form; apply note on ticked 4.6 |
| P58 | grounding, reader | design.md D8, tasks 6.3, 6.10 | major | topo refusals are a Kit 409 reduced to `{status}`; the PowerSync online path settles the outcome and throws only `{field, message}` | fixed | D8 names the topo refuse callback and `answerOf`/`Outcome`/`queue()`/`WriteRejection`; 6.3 tests a lines refusal and a thrown queued refusal; 6.10 drives the online clash on PowerSync |
| P59 | reader | design.md D9, task 6.8 | major | the toast's close button is neither Undo nor timeout; the refusal would stay hidden and come back | fixed | settle on every close except Undo; 6.8 verifies the close button |
| P60 | grounding, reader | design.md D9 | apply-note | a lines refusal's subject is `topos:<id>`; the block page needs the topo's block; Zero `refusals()` needs the answered phase too | apply-note | task 6.7 apply note |
| P61 | reader | design.md D8 | apply-note | resolve `by` through `toAuthor` | apply-note | superseded by P63 |
| P62 | reader | tasks.md 6.1 | apply-note | `updateBlockRow` refuses a field before the pin; a name and pin clash lists only the name | apply-note | task 6.1 apply note |
| P63 | reader, grounding | tasks.md 6.4 (P61 note) | apply-note | `toAuthor` reads null as "Deleted user" and a missing row as a loading avatar, not "Someone else" | apply-note | task 6.4 apply note rewritten |
| P64 | reader | tasks.md 6.7 | nit | the verify step sat inside the apply note | fixed | moved back to the task |
| P65 | reader | design.md D8 | nit | `conflictBasis` and the form store are shared by both builds | fixed | D8 wording |
| P66 | reader, grounding | design.md D10 Conflict form | blocker | grade/rating do not call `typed`; conditions have no `FieldWrapper` | fixed | D10 now models the route form: a `FieldAccess` and `typed` effect per component-state input, `FieldConflict` for the conditions |
| P67 | reader, grounding | design.md D10, tasks 7.2, 7.5 | major | the edit page seeds only notes; the inputs read the prop, so `was` and a restore miss six fields | fixed | `ascent/editSeed.ts` and store seeding of all seven fields; 7.5 verifies a restored grade |
| P68 | reader, grounding | design.md D10 Queue | major | the create's `describe` (what `ascent`, page `routes:<id>`) never matches `keptRefusal`/`keptEdit` and reads as a refused create | fixed | own describe: kind `ascent`, page `ascents:<id>`, what `edit`; `SubjectTable` gains `ascents` |
| P69 | reader | design.md D10 Review line, offline-edits spec | major | the route page draws only some ascents, so a review line there misses rows and the hidden notice leaves the refusal invisible | fixed | review line on `AscentRow` wherever drawn; the notice keeps showing on the route page, steps back only on the restore form |
| P70 | grounding, reader | tasks 7.4, 7.7 | major | verify steps on no agreed seam | fixed | seam 10 added (component controls) |
| P71 | reader | tasks 7.4 | apply-note | `AscentDetail` omits `pending`; `dto.ts` comment "Negative while pending" goes stale | fixed | folded into D10 and 7.4 |
| P72 | reader, grounding | tasks 7.3 | apply-note | `apply` should use `writeEdit` and `text` like the area entry; `onDevice`/`describeRow` take no ascents | fixed | folded into D10 and 7.3 |
| P73 | reader, grounding | tasks 7.1 | apply-note | `was` on the shared schema widens the create; `updateAscentRow` needs `refuse` | fixed | `updateAscentSchema`, `refuse` in D10 and 7.1 |
| P74 | security | design.md D10 Server | apply-note | mentions notified from stale notes on a grade-only edit | fixed | D10 and 7.1 gate mentions on `notes` written |
| P75 | reader | offline-writes spec, refusal requirement | nit | Discard limited to area, block, route, topo | fixed | ascent added |
| P76 | reader, grounding | design.md D10 Review line, task 7.6 | major | `/routes/<id>/ascents` and the profile logbook draw `AscentRow` before the refusals answer, so the line is inserted into drawn rows | fixed | both pages hold rows until `refusalsAnswered()`; 7.6 verifies a cold load; `ProfileView` in x-paths |
| P77 | grounding | tasks 7.3 | apply-note | `editedWords` reads only name and description | apply-note | written under 7.3 |
| P78 | reader | tasks 7.3 | apply-note | `watchQueued` does not watch `ascents` | apply-note | written under 7.3 |
| P79 | reader, grounding | tasks 7.8 | apply-note | a kind label with `{name}` prints the route twice | apply-note | written under 7.8 |
| P80 | reader | tasks 7.1, 7.2 | apply-note | `ascent/mutators.ts` and `writes.ts` unnamed | apply-note | 7.1 names the client def; note under 7.2 |
| P81 | reader | design.md D10 Review line | nit | the profile logbook also draws `AscentRow` | fixed | named in D10 with P76 |
| P82 | reader | tasks 7.6 | major | the cold-load check cannot be written at seam 8 | fixed | moved into 7.9's drive for both pages; 7.6 keeps seam 8 for the line |
| P83 | reader | tasks 7.6 | apply-note | `logbookPlaced` ignores the hold, so later profile sections draw first | apply-note | written under 7.6 |
