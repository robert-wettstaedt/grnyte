# Plan review

Status: clean (2026-12-23)

Round 1: snapshot 9c9cda19e. Reader: 6 major, 7 apply notes, 1 nit. Grounding: 1 blocker, 4 major, 5 apply notes. All
hold; both paraphrases match the intent.

Round 2: snapshot 3470173ca. Reader: 2 blockers, 1 major, 3 apply notes. Grounding: 2 blockers, 1 major, 2 apply notes,
on the same points. P4, P6, P7 and P16 reopened in part, the rest confirmed. All hold.

Round 3, the last: snapshot ab7f0e995, grounding only. 1 major, 1 apply note, both on wording, both fixed. No blocker.

## Findings

| #   | raised by         | at                    | severity   | claim                                                                              | status                                                      |
| --- | ----------------- | --------------------- | ---------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| P1  | grounding         | design.md 1           | blocker    | `setStop` settles when a move starts, so `done` cannot hang on it                  | fixed: `done` after the move's duration, tested in 2.1      |
| P2  | reader            | design.md 1           | major      | an asked place that cannot be framed leaves the content unframed                   | fixed: `fitContent` whenever there is no focus, 3.5         |
| P3  | reader            | design.md 3           | major      | a search without a match looks like loading and unmounts the map                   | fixed: "not read yet" apart from "nothing matches"          |
| P4  | reader, grounding | proposal.md, design 3 | major      | a grade range and "to do" must not need route rows; nothing said while routes sync | fixed: `summary.ts` shared, and what shows until synced     |
| P5  | reader            | design.md 3           | major      | no route count and no bars in the sheet without a filter                           | fixed: counts from summaries, 6.5                           |
| P6  | reader            | design.md 3           | major      | an open top area of a crowded region loses its blocks                              | fixed: the whole chain, tested in 4.1; the sheet stays      |
| P7  | reader            | design.md 5           | major      | hiding names that always show breaks `map/markers`; section 5 not in the proposal  | fixed: names in the way are placed again; proposal          |
| P8  | reader, grounding | .openspec.yaml        | major      | `apps/web/src/lib/components/**` missing                                           | fixed                                                       |
| P9  | grounding         | tasks.md              | major      | tasks without a check, or with several edits                                       | fixed                                                       |
| P10 | grounding         | tasks.md              | major      | new files not marked                                                               | fixed: marked in the design                                 |
| P11 | reader, grounding | design.md 2           | apply-note | full `powersync/` folder, `URLSearchParams`, types the moved code needs            | fixed in the table                                          |
| P12 | reader            | design.md 1, 4        | apply-note | `framing` and the rung arithmetic would be written twice                           | fixed: shared, 1.5 and 1.8                                  |
| P13 | reader            | design.md 4           | apply-note | announcement and "loading first" not covered                                       | fixed                                                       |
| P14 | reader            | design.md 4           | apply-note | departs from decision 9 without naming it                                          | fixed                                                       |
| P15 | grounding         | design.md 1           | apply-note | `userInteraction` may be true for a move of ours on Android; easing needed         | fixed                                                       |
| P16 | grounding         | design.md 1, 3        | apply-note | `useQuery` has no switch; `EXPO_PUBLIC_MAP_AT` loses its start                     | fixed                                                       |
| P17 | reader            | proposal.md, design 5 | apply-note | tables incomplete; `Volume Test` undefined                                         | fixed                                                       |
| P18 | reader, grounding | design.md 3           | blocker    | the whole chain of areas in the layout breaks usual areas and crowded regions (P6) | fixed: the chain goes to `narrowBlocks` only, tested in 4.1 |
| P19 | reader, grounding | design.md 5           | blocker    | `settled` means below, so names cannot be held where they are (P7)                 | fixed: `settled` becomes a side, 5.2                        |
| P20 | reader, grounding | design.md 3, 4.2      | blocker    | "to do" needs the sent routes' rows (P4)                                           | fixed: read by id, both streams, 4.2                        |
| P21 | reader            | design.md 1, 3        | apply-note | "Show on map" does nothing for an open area no longer drawn                        | fixed                                                       |
| P22 | reader            | design.md 5           | apply-note | the outline stays hidden after its marker has handed over                          | fixed, 5.1                                                  |
| P23 | grounding         | design.md 1           | apply-note | a reader claim alone does not stop the first framing (P16)                         | fixed: applied as a focus                                   |
| P24 | reader, grounding | tasks.md              | apply-note | found item without a mark; `thumbs.ts` not in the design                           | fixed                                                       |
| P25 | grounding         | design.md 5           | major      | one lower bound hides the previews of small outlines                               | fixed: hidden only while the marker is in full view, 5.1    |
| P26 | grounding         | design.md 1           | apply-note | the table still leaves out an open area no longer drawn                            | fixed                                                       |
