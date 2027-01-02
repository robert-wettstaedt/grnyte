Status: clean (2027-01-02, convergence stop after round 2)

## Round 1

Snapshot: 805b5eac71522949b4c166b38b207f0ab93b8db7

Reader, what this proposes: the Profile tab gets a section "First ascents" below the projects, a card of the first six routes with place and year and the own ascent type, "Show all" to the existing page, also below the invitation of a person without ascents, a note with "Retry" when unreadable, no section without first ascents.

Reader, how the system works: `useFirstAscents` gives ids and years, `useRouteRows` the rows, `RouteCard` draws six with placeholders and "Show all"; the page hands keyed `sections` through `LogbookList` to `AscentList` as footer parts; today no footer shows under a notice, which fills the page; `useProjectSections` is the pattern.

Grounding: 35 claims, 2 contradicted (P1, P2), 1 missing (P7).

## Round 2

Snapshot: cef3e4e09ef6ecca59067d29424430168a17444e

Reader, what this proposes: as in round 1, and the page with all first ascents shows the year too; the invitation waits behind placeholders until the ids are read.

Reader, how the system works: as in round 1; `useProjectSections` holds its old list until the next read has ended, and `whole` is true for an empty logbook.

Grounding: every claim in the changed lines holds.

## Findings

| #   | raised by         | file:line     | severity   | claim                                                                      | status     | reason/evidence                                                                  |
| --- | ----------------- | ------------- | ---------- | -------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------- |
| P1  | reader, grounding | design.md:101 | blocker    | "LogbookList passes no part with a notice" is false: held project sections | fixed      | the page passes project sections only while the logbook has rows                 |
| P2  | reader, grounding | tasks.md:16   | blocker    | useFirstAscents.ts has no fallow-ignore line                               | fixed      | dropped everywhere                                                               |
| P3  | reader            | design.md:91  | major      | "Retry" removes the section while the ids load again                       | fixed      | shownOf keeps failed until the read has ended; spec and motion say so            |
| P4  | reader, grounding | design.md:88  | major      | profile/ would hold eight modules                                          | fixed      | the read moves with the section into profile/routes/firstAscents/                |
| P5  | reader            | design.md:33  | major      | the page with all first ascents would not show the year                    | fixed      | detailOf on the page, task 1.8                                                   |
| P6  | reader            | design.md:101 | major      | the invitation jumps when the section comes                                | fixed      | pending: placeholders until the ids are read; the rest named in the motion table |
| P7  | grounding         | tasks.md:17   | major      | research file not marked create                                            | fixed      | task 1.10                                                                        |
| P8  | grounding         | tasks.md      | major      | tasks without verification, joined edits                                   | fixed      | tasks split, each with a check                                                   |
| P9  | reader, grounding | design.md:93  | apply-note | placeLine for a route without a place                                      | apply-note | in the test of 1.2                                                               |
| P10 | reader            | design.md:90  | apply-note | whole alone is enough                                                      | fixed      | shownOf takes whole only                                                         |
| P11 | reader            | design.md:76  | apply-note | PWA shows first ascents below a failed logbook                             | fixed      | row added as a question                                                          |
| P12 | reader            | design.md:101 | apply-note | ui/README.md says a notice stands in the middle                            | fixed      | task 1.6, x-paths                                                                |
| P13 | reader, grounding | various       | nit        | issues:followup, apostrophe, wording, sweep sizes                          | fixed      |                                                                                  |
| P14 | reader, grounding | design.md:102 | major      | pending hides note and invitation on "Retry" for a person without ascents  | apply-note | sits on the fix of P6; design corrected, test case under task 1.2                |
| P15 | reader, grounding | design.md:97  | major      | failed is not kept while the rows load again                               | apply-note | sits on the fix of P3; design corrected, test case under task 1.2                |
| P16 | reader            | design.md:110 | apply-note | project sections fade out below the invitation                             | apply-note | motion table and task 2.3                                                        |
| P17 | reader, grounding | design.md:34  | nit        | non-goal contradicted the page change                                      | fixed      |                                                                                  |
