# Plan review

Status: clean (2026-12-28)

## Snapshots

- Round 1: ba434f362 (an earlier start was stopped: the look changed)
- Round 2: 02d70642c

## Findings

| #   | Raised by         | Where               | Severity   | Claim                                       | Status | Reason                                                                                               |
| --- | ----------------- | ------------------- | ---------- | ------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------- |
| P1  | reader, grounding | proposal.md:6       | blocker    | There is no native area form in this base   | fixed  | Names #1647 and what waits for it                                                                    |
| P2  | reader            | design.md:17        | major      | A long name wraps on Android                | fixed  | One line with an ellipsis, in design and task 1.3                                                    |
| P3  | reader            | design.md:52        | major      | The row breaks "up to three" in a group     | fixed  | It belongs to its field and does not count; shown to the maintainer in the sketch; AGENTS.md says so |
| P4  | reader            | tasks.md:16         | major      | Tablet and foldable missing                 | fixed  | Task 2.1                                                                                             |
| P5  | reader            | design.md:34        | apply-note | No words for a name on its way              | fixed  | The sentence without a name                                                                          |
| P6  | reader, grounding | tasks.md:5          | apply-note | AGENTS.md not updated                       | fixed  | Task 1.4, x-paths                                                                                    |
| P7  | grounding         | design.md:19        | major      | HIG says "similar size", not "short labels" | fixed  | Corrected, unevenness named                                                                          |
| P8  | grounding         | design.md, Props    | major      | The switch has no spoken name               | fixed  | `label` prop                                                                                         |
| P9  | grounding         | design.md, the line | apply-note | `useTimeAgo` takes a number                 | fixed  | `at` is a number                                                                                     |
| R1  | reader            | design.md:18        | major      | Material's page was not read                | fixed  | Read in a browser, row corrected, text fields added                                                  |
| R2  | reader, grounding | design.md:33        | apply-note | `useTimeAgo` takes no `null`                | fixed  | `timeAgo` with `useNow`                                                                              |
| R3  | reader            | tasks.md:12         | apply-note | No story without a time                     | fixed  | Task 1.4                                                                                             |

Round 2 ended by the convergence stop: its one major point sat on a fix of round 1 and changed no behaviour.
