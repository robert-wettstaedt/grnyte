# Plan review

Status: clean (2026-12-26)

Round 1: `c9fd8a079b5964957542b4b7d64d595cc8bc8eca`, reader and grounding. Both paraphrased the plan as meant.

Round 2: `9e301d8c795a2acd63ce171dbb25099da00ec3b6`, a fresh reader and grounding. P1 to P20 confirmed, no blocker and no major.

| #   | raised by         | place           | severity   | claim                                                                              | status     | reason                                                                               |
| --- | ----------------- | --------------- | ---------- | ---------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------ |
| P1  | reader, grounding | design 3        | blocker    | `files?: MediaFile[]` does not fit `CardEntity`, and videos would be called photos | fixed      | The app's file carries `bunnyStreamFk` too                                           |
| P2  | reader, grounding | design 4        | blocker    | "Community favorite" names no route, so nothing says which climb it means          | fixed      | Its climb comes first too, found by a `ref` on the claim                             |
| P3  | reader, grounding | design 2        | blocker    | No name is stored for a deleted ascent                                             | fixed      | Trash icon and "Ascent", as on the web                                               |
| P4  | reader, grounding | design, tasks   | blocker    | `Climb.tsx` and `climb.ts` clash on a disk that ignores case                       | fixed      | `rules.ts`                                                                           |
| P5  | grounding         | design, context | blocker    | `AscentRow` is on no route page                                                    | fixed      | True at that snapshot; the branch has since moved onto the commit that adds the page |
| P6  | grounding         | tasks 2.1, 2.3  | major      | No recording before the edit, and no story that opens on a tap                     | fixed      | Task 2.1                                                                             |
| P7  | reader, grounding | tasks 2, 4      | major      | `ToggleRow` and `TypeBadge` need stories                                           | fixed      | Tasks 2.2, 2.4                                                                       |
| P8  | grounding         | task 4.1        | major      | Five components in one task, checks missing                                        | fixed      | Split                                                                                |
| P9  | reader            | design 1, 8     | major      | A plain row's label on the row hides the route's link                              | fixed      | The label stays on the view behind the content                                       |
| P10 | reader            | design, risks   | major      | The frame's jump is left as an "if"                                                | fixed      | Decision 9, task 4.1                                                                 |
| P11 | reader, grounding | design          | major      | No table of guideline pages, no differences from the web                           | fixed      | Both added                                                                           |
| P12 | reader, grounding | design 7        | apply-note | Margin twice                                                                       | fixed      | Decision 7                                                                           |
| P13 | reader            | design 8        | apply-note | Two grades read out without a label                                                | fixed      | Decision 8                                                                           |
| P14 | reader            | design 4        | apply-note | The strip's text has too little contrast                                           | fixed      | Measured, `onTintWash`                                                               |
| P15 | reader            | design 6        | apply-note | `Thumbs` is not named                                                              | fixed      | Decision 6                                                                           |
| P16 | reader, grounding | design 2        | apply-note | Stars of 0 mean none                                                               | fixed      | Decision 2, task 3.2                                                                 |
| P17 | reader, grounding | design 4        | apply-note | "Same claim" by value, not by reference                                            | fixed      | By `ref`                                                                             |
| P18 | grounding         | design 4        | apply-note | Android has inner corners below the strip                                          | fixed      | Decision 4                                                                           |
| P19 | grounding         | task 4.2        | apply-note | `cardOf` is typed to `CardEntity`                                                  | fixed      | Task 4.2                                                                             |
| P20 | grounding         | task 1.3        | apply-note | `EventCard.svelte.test.ts` already pins the texts                                  | fixed      | Task 1.4                                                                             |
| P21 | reader, grounding | design 4        | apply-note | A promoted upload's `ref` matches no row                                           | apply-note | Under task 1.3                                                                       |
| P22 | reader, grounding | design 4        | apply-note | Contrast on iOS is 7.1:1 and 7.2:1; Android cannot be tested in Node               | fixed      | Corrected, note under 3.4                                                            |
| P23 | reader, grounding | task 3.1        | apply-note | Its second check needs the stories                                                 | fixed      | Moved to 4.4                                                                         |
| P24 | reader            | task 5.3        | apply-note | The foldable is missing                                                            | fixed      | Added                                                                                |
