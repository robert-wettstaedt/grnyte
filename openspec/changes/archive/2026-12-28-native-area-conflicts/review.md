# Plan review

Status: clean, 2026-12-28

## Round 1

Snapshot `dcb02db298ebd357fc4bb3459d2ff75dc5a0193a`. Reviewers: reader, grounding.

**What this proposes (reader).** When a save of the native area form is refused because someone else changed the same field, the form
stays open. It counts the conflicts above the fields and puts each field in its own card, with `ConflictField` below a
conflicting one. Choosing a side swaps the field's text. The next save compares with the row now on the device. The state lives
in a reusable hook, `useConflicts`, over pure rules in `choices.ts`.

**How the existing system works (reader).** A save is queued, written to the device row at once and marked `pending`. A refusal can name
conflicts, but `useQueuedSave` passes on only the refusal. The other version is on the device only once the server's copy has replaced
the pending row. `saveArea` sends `was`, and the server refuses a field whose stored value differs from it. `useFormRow` freezes the
first row it reads, so a live query is needed as well.

**Claims (grounding).** 22 checked: 19 hold, 2 contradicted (#P1, #P5), 1 missing (#P5). There is no moment in which `pending` is
empty while the row still holds the refused value.

| #   | Raised by | Severity   | Claim                                                                                                | Status                                                |
| --- | --------- | ---------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| P1  | both      | major      | A third save that has synced is overwritten unseen                                                   | fixed: `theirs` is kept as shown                      |
| P2  | reader    | major      | The side goes stale while the other version is not there                                             | fixed: derived from the value                         |
| P3  | both      | major      | "Mine" can answer `undefined`                                                                        | fixed: `mine` is always set                           |
| P4  | both      | major      | Nobody calls the haptics or reads the count out, and a second refusal shows nothing                  | fixed: `useQueuedSave` and `add`; the choice goes off |
| P5  | both      | blocker    | `useLayoutMotion` has no fades with reduced motion; no task, file or mechanism for the cards' motion | fixed: Motion, tasks 2.1, paths                       |
| P6  | reader    | major      | No table of the guideline pages                                                                      | fixed                                                 |
| P7  | grounding | major      | The tests of `saveArea` cannot be seen red                                                           | fixed: moved to 1.1, `saveArea` unchanged             |
| P8  | both      | apply-note | `picks` after a second refusal                                                                       | fixed in the design                                   |
| P9  | both      | apply-note | ISO time against milliseconds                                                                        | fixed in the design                                   |
| P10 | grounding | apply-note | `Values extends object` does not fit `conflictBasis`                                                 | fixed in the design                                   |
| P11 | both      | apply-note | `x-paths` too narrow                                                                                 | fixed                                                 |
| P12 | grounding | apply-note | Tasks without a check; 2.3 too large                                                                 | fixed: split                                          |

## Round 2

Snapshot `2db9b231a8be073b96cec575c5aaf0734213374d`. Reviewers: reader (fresh), grounding. P1 to P12 confirmed. No blocker. The one major is the order of two
tasks on lines of the last fix, so the review converged.

**What this proposes (reader).** A refused save that names conflicts keeps the form open. It counts the conflicts above the fields, splits name and
description into their own cards, and puts `ConflictField` below each conflicting one. Pure rules hold `mine` and the first-seen
`theirs`; the side is derived from the value. The next save sends the shown `theirs` as `was`, so a third save is refused, not overwritten.

| #   | Raised by | Severity   | Claim                                                        | Status              |
| --- | --------- | ---------- | ------------------------------------------------------------ | ------------------- |
| P13 | both      | major      | 2.1's story needs the cards of 2.3                           | apply-note          |
| P14 | both      | apply-note | `AreaValues` is an interface                                 | apply-note          |
| P15 | grounding | apply-note | `arrived` can take the row from before the save              | apply-note          |
| P16 | reader    | apply-note | A closed form must stay silent                               | apply-note          |
| P17 | grounding | apply-note | iPhone: reduced motion, and a second conflict later          | apply-note          |
| P18 | reader    | nit        | After "Theirs" and one key, "Mine" is the text with that key | as on the web       |
| P19 | reader    | nit        | The web's gap has no issue yet                               | written as an issue |
