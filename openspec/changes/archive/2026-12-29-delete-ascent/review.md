# Plan review

Status: clean, 2026-12-29

## Rounds

- Round 1, 2026-12-29: reader and grounding. Not clean.
- Round 2, 2026-12-29: grounding, on the fixes. No blocker, one major with its fix named; applied as named.

## Findings

| #   | raised by | file:line                   | severity   | claim                                                     | status   | reason/evidence                    |
| --- | --------- | --------------------------- | ---------- | --------------------------------------------------------- | -------- | ---------------------------------- |
| 1   | both      | proposal.md:11              | blocker    | The button's text is not the web's                        | fixed    | The exception is named             |
| 2   | grounding | proposal.md:40              | blocker    | The vote number rolls, the bars change at once            | fixed    | Motion table                       |
| 3   | grounding | proposal.md:14              | blocker    | A deleted last page shows the one before                  | fixed    | Proposal and spec                  |
| 4   | reader    | proposal.md:61              | major      | `moderation/removal-decisions` asks an admin for a choice | fixed    | Spec delta, design decision 4      |
| 5   | grounding | tasks.md:11                 | major      | The viewer's other cases have no check                    | fixed    | Task 2.3                           |
| 6   | grounding | tasks.md:12                 | major      | Two edits in one task, no check                           | fixed    | Tasks 2.4 and 2.5                  |
| 7   | both      | proposal.md:36              | apply-note | A further ascent moves up on the route page               | fixed    | Motion table, task 3.2             |
| 8   | both      | design.md:26                | apply-note | The toast's type                                          | fixed    | `info`                             |
| 9   | grounding | design.md:51                | apply-note | "Checked" reads as done                                   | fixed    | "To check"                         |
| 10  | grounding | tasks.md:24                 | apply-note | No checkbox under Discovered                              | fixed    |                                    |
| 11  | grounding | proposal.md:64              | apply-note | Both are sent only after a first try                      | fixed    |                                    |
| 12  | reader    | tasks.md:19                 | apply-note | Foldable missing                                          | fixed    | Task 3.4                           |
| 13  | reader    | route-ascents/spec.md:38    | apply-note | The refusal notice does not name the ascent               | deferred | Shared queue: #1815                |
| 14  | grounding | removal-decisions/spec.md:7 | major      | The delta contradicts the main requirement                | fixed    | MODIFIED, with the exception in it |
| 15  | grounding | proposal.md, Non-goals      | apply-note | Names the wrong rule for #1814                            | fixed    |                                    |
