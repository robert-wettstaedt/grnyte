Status: clean 2027-01-01

Round 1: 878b3f946 (reader, grounding). Round 2: ff79718fe (both, on the diff); what it left was test wording.

| #   | raised by | file                            | severity   | claim                                                                                   | status                                                      |
| --- | --------- | ------------------------------- | ---------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| P1  | both      | design.md D3                    | blocker    | `BlockForm` falls back to `initialEstimated` for a removed pin                          | fixed: D3, task 3.1                                         |
| P2  | grounding | spec.md                         | major      | contradicts "An uploaded edit waits" in the main spec                                   | fixed: MODIFIED requirement                                 |
| P3  | reader    | spec.md                         | major      | "Move on the map" sends only the pin                                                    | fixed: limited to Save, non-goal with an issue, test in 3.1 |
| P4  | reader    | spec.md                         | major      | a list changed since is not checked against the value shown                             | fixed: sentence and scenario                                |
| P5  | both      | tasks.md                        | apply-note | markers, red tests, green steps, comments, key order, edits without a pin               | fixed                                                       |
| P6  | both      | tasks.md 1.3, 2.1, design.md D3 | major      | the named mutation cannot turn 1.3 red; a scenario without a test; "as today" too broad | fixed                                                       |
