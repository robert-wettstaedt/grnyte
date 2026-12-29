# Plan review

Status: clean (2026-12-29)

Round 1: snapshot `35406f139`, 1 blocker, 3 majors.

Paraphrase (reader, round 1), shortened: the change adds the rules, with no visible UI, for opening a native form with a
refused write. The shared package gets `restoreFields`, `RefusedWrite` and `beforeWrites`; native finds a refusal by its
id, turns it into a seed, values and choices, and clears its notice or queues again what waited on it after the save.

Round 2: snapshot `27f63fc37`, 1 major, 4 apply-notes. The major sits on a round 1 fix and is a detail of one function, so
the review ends here (convergence stop).

## Findings

| #   | raised by         | file:line             | severity   | claim                                                                                        | status     | reason/evidence                                     |
| --- | ----------------- | --------------------- | ---------- | -------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------- |
| P1  | grounding, reader | design.md, decision 2 | blocker    | `awaitsServer` is false while a newer write is queued, so a refused edit is lost             | fixed      | the test is `pending` now; case added to 3.1        |
| P2  | grounding, reader | design.md, decision 3 | major      | Requeueing what waited on a create refused after its form closed sends it alone              | fixed      | `replaceRefusal`, tasks 2.3 to 2.5                  |
| P3  | grounding, reader | design.md, decision 1 | major      | Choices that arrive after the first render are missed                                        | fixed      | the rule for late choices is stated                 |
| P4  | reader            | design.md, decision 3 | major      | Saving again is not safe when the second save differs                                        | fixed      | claim dropped, limit stated, same as the web app    |
| P5  | grounding         | design.md, decision 3 | apply-note | `isOpen` must not be asked twice                                                             | fixed      | stated                                              |
| P6  | reader            | design.md, decision 1 | apply-note | `Choice.was` is not specified                                                                | fixed      | stated, asserted in 2.1                             |
| P7  | reader            | tasks.md, 4.2         | apply-note | Name `issues:followup` and what goes to #1803                                                | fixed      |                                                     |
| P8  | grounding         | tasks.md, 4.3         | nit        | No driving, reads not named                                                                  | fixed      | reads named; no screen changes, so nothing to drive |
| P9  | reader            | design.md, decision 2 | major      | `pending` does not mean that the row still shows the refused value: Theirs would be withheld | apply-note | decided per field; cases in 1.2 and 3.1             |
| P10 | grounding, reader | design.md, decision 1 | apply-note | Choices are also held once the other version arrived                                         | fixed      |                                                     |
| P11 | grounding         | design.md, decision 3 | apply-note | For an edit "gives way" is `settle`                                                          | fixed      |                                                     |
| P12 | reader            | design.md, decision 3 | apply-note | Waiting writes move to the root of the new refusal                                           | fixed      |                                                     |
| P13 | grounding         | design.md, decision 2 | apply-note | An edit refused under a queued one has no conflicts                                          | fixed      | sentence dropped                                    |
