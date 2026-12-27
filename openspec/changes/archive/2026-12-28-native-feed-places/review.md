# Plan review

Status: clean (2026-12-27, after round 3, by the convergence rule)

Round 1: 280f2e23b37a9232601c764f34a0e7499f64debc

Round 2: c8e5def476bc1fab490c7c150bb20cb4e798eaee

Round 3: 22966faf3561292ccc777e3e06782fefec49b94f

## Paraphrases, round 1

**What this proposes.** In the native feed, an entry about areas, blocks or routes gets a grouped box with one row per thing: kind icon, name, stars and grade, where it lies, and an arrow. A tap opens the area or block on the map; a route says that its page is not built yet. Entries about added photos or videos show them side by side, and the sentence stays the link. Reactions stand in the row they are about, and the button to react shows only when the entry is about one thing. No map, schema change, new message or new read.

**How the existing system works, per this plan.** The shared `eventCard` turns grouped events into a view with at most four `rows`, an overflow count, `files`, a `tier` and leftover `bars`. `FeedScreen` draws `AscentEntry` when every row is an ascent, and otherwise `PlainEntry`, which shows only the sentence and reactions. `toEvent` builds each row's entity from a stored card that already nests the parents. `targetOf` decides where an entry about one thing leads. Reads are `useFeed`'s local statement, writes its reaction mutator.

## Paraphrases, round 2

**What this proposes.** An entry about areas, blocks or routes gets a box with one row per thing: kind icon, name, stars and grade, where it lies, and an arrow. A tap opens the area or block on the map; a route says its page is not built yet. Entries about added photos or videos show them side by side, and their sentence stays the link. The exception is an upload that became a community favorite: it gets the box, because the claim needs one. Reactions stand in the row they are about. There is no map, schema change, new message or new read.

**How the existing system works, per this plan.** The shared `eventCard` turns grouped events into a view with at most four `rows`, an overflow count, `files`, a `tier`, leftover `bars` and perhaps one claim (`accolade`). `FeedScreen` draws `AscentEntry` when all rows are ascents, otherwise `PlainEntry` with only the sentence and reactions. `toEvent` builds each entity from a stored card that already nests its parents. A row whose thing is gone is a `tombstone`. `ClimbGroup` now holds the box, the claim strip and the "n more" line.

## Paraphrases, round 3

**What this proposes.** An entry about areas, blocks or routes gets the grouped box that climbs already have. It has one row per thing: kind icon, name, stars and grade, where it lies, and an arrow. A tap opens the area or block on the map; a route says that its page is not built yet. Added photos and videos stand side by side in the plain entry, whose sentence stays the link. An upload the community made a favorite gets the box instead. Things that are gone never get a row, and there is no map, message, read or schema change.

**How the existing system works, per this plan.** `eventCard` turns a group of events into a view: at most four `rows` plus an overflow count, `files`, a `tier`, leftover `bars` and at most one claim. `FeedScreen` draws `AscentEntry` when all rows are ascents, else `PlainEntry`. `toEvent` builds each entity from a stored card that already nests its parents. A file outlives its deleted place and gives that place an entity with an empty name, so `state: 'entity'` does not prove that the place exists. `ClimbGroup` holds the box, the claim strip and the "n more" line, and `targetOf` says where an entry about one thing leads.

## Claims

Every claim about existing code held in round 1 except these: the key of an upload (P1) and the stored name of a deleted thing (P3).

## Findings

| #   | raised by         | where                | severity   | claim                                                                             | status     | reason                                  |
| --- | ----------------- | -------------------- | ---------- | --------------------------------------------------------------------------------- | ---------- | --------------------------------------- |
| P1  | reader, grounding | design, decision 1   | blocker    | Several files uploaded together have the key `events_groupUploads`                | fixed      | Both keys, tests with one and several   |
| P2  | reader            | design, decision 4   | major      | The community's claim on a place is dropped silently                              | fixed      | `RowGroup` draws it, also for an upload |
| P3  | grounding, reader | design, decision 2   | major      | A row of a deleted thing beside a live one does not occur, and has no stored name | fixed      | No such row; such an entry stays plain  |
| P4  | reader, grounding | tasks 2.1 to 2.3     | major      | Parts used from other folders need stories                                        | fixed      | Named in the tasks                      |
| P5  | reader, grounding | tasks 2.3            | apply-note | An upload has the verb `add`                                                      | fixed      | Named in the tasks                      |
| P6  | grounding         | design, decision 4   | apply-note | The line for what is left out would count shown photos                            | fixed      | It counts none                          |
| P7  | reader            | proposal             | apply-note | More than new things get the row                                                  | fixed      | Named                                   |
| P8  | reader            | design, risks        | apply-note | The owner's three sketches and `tier` are not explained                           | fixed      | Explained                               |
| P9  | grounding         | tasks                | apply-note | Files not marked create or modify                                                 | fixed      | Marked                                  |
| P10 | reader            | design, decision 1   | blocker    | Reopens P3: with an upload a deleted place stays as a row with an empty name      | fixed      | "Still there" is `places`, not `state`  |
| P11 | reader            | design, decision 4   | major      | The claim may stand above the wrong row                                           | fixed      | `climbOrder`, and a story               |
| P12 | reader            | tasks 2.1            | apply-note | `BADGE` used from another folder makes `Climb.tsx` need a story                   | fixed      | Moves to `ui/group.ts`                  |
| P13 | grounding         | design, motion table | apply-note | Deleting the first added thing gives the entry a new key                          | fixed      | Named                                   |
| P14 | reader            | design, decision 4   | major      | The claim stands above the wrong row when its thing is left out                   | apply-note | Task 2.1                                |
| P15 | reader, grounding | design, decision 1   | apply-note | A person has no `places` and still leads to their page                            | apply-note | Task 1.2                                |
| P16 | grounding         | tasks 2.1            | apply-note | The indent has the same import problem as `BADGE`                                 | apply-note | Task 2.1                                |
