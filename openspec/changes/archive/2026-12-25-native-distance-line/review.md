# Plan review

Status: clean (2026-12-25). The wording on a position's age and on leaving while locating changed during apply; the code review checked it against the code.

Round 1: snapshot `fd734d9d2f03b5b96abfb48df5fba59b4b8d0468`. Reviewers: reader, grounding.
Round 2: snapshot `81e1e3b828e7c1005e2f6d2b0011fc6e24e3af68`. Same reviewers. No blocker, no major.

## Findings

| #   | raised by         | file:line      | severity   | claim                                                                                            | status     | reason/evidence                                                                |
| --- | ----------------- | -------------- | ---------- | ------------------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------ |
| P1  | reader            | design.md:35   | major      | The 10-minute rule differs between spec and design on iOS, and ignores a return from another tab | fixed      | Spec names the iOS rule; the return to the map counts too                      |
| P2  | reader            | design.md:29   | major      | "Show distance" does nothing without a position                                                  | fixed      | "Locating…", then a message after 15 s                                         |
| P3  | reader            | design.md:47   | major      | A line that appears while a place is open pushes the actions down                                | fixed      | It waits for the next place                                                    |
| P4  | reader, grounding | tasks.md:7     | major      | `map/location/` would exceed 7 modules                                                           | fixed      | Subfolders `read/` and `line/` named                                           |
| P5  | reader            | design.md:38   | major      | No guideline table, no comparison with the web app                                               | fixed      | Both added                                                                     |
| P6  | grounding         | design.md:28   | blocker    | An ended "allow once" is not `undetermined` on Android                                           | fixed      | Table explains it, the line goes there; checked in 3.3                         |
| P7  | grounding, reader | proposal.md:27 | blocker    | The capability is no main spec, and the parent's requirement overlaps                            | fixed      | Parent cut to the Distance sort, task 2.4                                      |
| P8  | grounding         | design.md:40   | blocker    | The web line is 11 px, not 15 pt                                                                 | fixed      | Named as a difference                                                          |
| P9  | grounding         | tasks.md:5     | major      | Tasks without a check, components without a path                                                 | fixed      | Paths, create or modify, and checks added                                      |
| P10 | both              | proposal.md:37 | apply-note | Six more web importers                                                                           | fixed      | Task 1.1                                                                       |
| P11 | both              | design.md:15   | apply-note | Unit system and messages not named                                                               | fixed      | Design decision 2                                                              |
| P12 | reader            | design.md:19   | apply-note | No case for a permission not read yet                                                            | fixed      | The line decides on its room after the first answer                            |
| P13 | both              | design.md:35   | apply-note | The arrival time needs its own field; a return would flicker                                     | fixed      | Design decision 1                                                              |
| P14 | reader            | design.md:54   | apply-note | Use the app's own `useReducedMotion`                                                             | rejected   | The entering and exiting animations follow the system's setting themselves     |
| P15 | both              | tasks.md:7     | apply-note | "Further" cannot fail against an always-distance rule                                            | fixed      | Its own mutation in 1.2                                                        |
| P16 | grounding         | design.md      | nit        | Reads and writes not stated in the design                                                        | fixed      | Design decision 1                                                              |
| P17 | reader            | design.md:61   | apply-note | "Permission not read yet" stands only in this file (P12)                                         | fixed      | Design decision 2                                                              |
| P18 | reader            | tasks.md:10    | apply-note | The iOS age rule has no automated test                                                           | apply-note | The reference time lives in the hook; checked by a real 10-minute pause in 3.2 |
| P19 | reader            | tasks.md:18    | apply-note | The 15 seconds and the toast in no build task                                                    | fixed      | Task 2.3                                                                       |
| P20 | grounding         | spec.md:1      | apply-note | A new capability needs a Purpose                                                                 | fixed      | Added                                                                          |
| P21 | grounding         | spec.md:8      | apply-note | The locating state breaks the "Show distance" rule read strictly                                 | fixed      | "known or awaited"                                                             |
