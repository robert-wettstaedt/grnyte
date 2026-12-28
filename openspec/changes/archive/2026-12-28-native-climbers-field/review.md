# Plan review

Status: clean (2026-12-28)

## Round 1

Snapshot `1d839facb2c2b92f4894d63e4cff0b0b13f4be9c`. Reader and grounding both ran. Not clean: 3 blockers, 1 major.

**What this proposes.** A form row, `FirstAscensionistsField`, shows the chosen names joined by commas and opens a page. `FirstAscensionistsPage` lets the reader search the region's first ascensionists, choose "Me", tick or untick people, and add an unknown name of at least 2 characters. The rules are plain functions in `rows.ts` with Node tests. The map filter's search field moves to `ui/search/` (as `NameSearch`, with `PillField`), so that `forms/` does not import from `map/`. No screen uses the field yet: #1734 brings the bar, the read, the leave question and the save.

**How the existing system works, per this plan.** A form page stands in `FormBody`, and `PageField` is a row that opens one. The tags field (#1649) adds `selectable`, which makes a `ListItem` choosable by a tap. The map filter's `ClimberList` picks people across regions by row id and cannot add a name. Its `ClimberSearch` is the title bar's search on iOS and a `PillField` above the list on Android. The save matches names with case ignored (`climberKey`) and the reader by account, `applyClimbers` changes the links on the device before the upload, and `ReadAnswer` says whether a list is complete.

### Claims about existing code

| Claim                                                                        | Result               |
| ---------------------------------------------------------------------------- | -------------------- |
| The web lets a name be added when the list failed, as `unanswered` does here | contradicted, see P2 |
| `DockedSearchBar` opens a view of its own                                    | contradicted, see P3 |
| The branch is based on the tags field's                                      | contradicted, see P1 |
| `applyClimbers` reads the links before it deletes                            | holds                |
| The messages exist in both languages                                         | holds                |
| `forms/` imports nothing from `map/`                                         | holds                |

## Round 2

Snapshot `65b5aae65cbcc116b9a77e91b24b65a5e7c67d2d`. Fresh reader and resumed grounding both ran; P1 to P14 confirmed.

The reader's paraphrase matches round 1's and the intent. Its round was clean with 2 apply notes. Grounding found one wrong claim about existing code, P15, fixed in one line of the design and covered by a test.

## Round 3

Snapshot `464dc65e954a6b154bc2299ceefda33e05355351`. Grounding only, on the lines of P15 to P17: all confirmed, nothing new. Clean.

## Findings

| #   | Raised by | Where                     | Severity   | Claim                                                       | Status | Reason                                          |
| --- | --------- | ------------------------- | ---------- | ----------------------------------------------------------- | ------ | ----------------------------------------------- |
| P1  | reader    | design.md:6               | blocker    | The change is not based on the tags field's branch          | fixed  | Rebased onto it                                 |
| P2  | grounding | design.md:64              | blocker    | The web adds no name while offline and never synced         | fixed  | Listed as on purpose                            |
| P3  | grounding | design.md:21              | blocker    | `DockedSearchBar` stays in place                            | fixed  | Row corrected                                   |
| P4  | both      | design.md:39, tasks.md:7  | major      | Two people with one name can both be chosen, or share a key | fixed  | Rule in the design, test in 1.1                 |
| P5  | reader    | design.md:36              | apply-note | The order under a search is not said                        | fixed  | Added names come last                           |
| P6  | reader    | design.md:42              | apply-note | "Nobody has it" must mean the whole region                  | fixed  | Said in the design                              |
| P7  | reader    | design.md:45              | apply-note | The hint could stand below "Me"                             | fixed  | Said in the design                              |
| P8  | both      | design.md:49, tasks.md:13 | apply-note | The type `SearchRowRef` must move too                       | fixed  | In 2.1 and `x-paths`                            |
| P9  | both      | design.md:33              | apply-note | Twice the margin on Android                                 | fixed  | The page takes `PillField` itself               |
| P10 | both      | design.md:47              | apply-note | `SearchNotice` is a React Native view                       | fixed  | Said in the design                              |
| P11 | reader    | design.md:35              | apply-note | Names sort with `nameCollator`                              | fixed  | Said in the design                              |
| P12 | reader    | tasks.md:21               | apply-note | No story for `unanswered`                                   | fixed  | In 3.2                                          |
| P13 | reader    | design.md:76              | apply-note | Late names land between rows                                | fixed  | Said in the table                               |
| P14 | grounding | proposal.md:26            | apply-note | The web field's own type is `FaClimber`                     | fixed  | Reworded                                        |
| P15 | grounding | design.md, tasks.md:7     | blocker    | The save merges accounts only for the reader                | fixed  | Rule narrowed, test in 1.1                      |
| P16 | reader    | design.md:37              | apply-note | Past the limit, someone taken off vanishes                  | fixed  | They stay until the search changes, test in 1.1 |
| P17 | reader    | design.md:40              | apply-note | The reader merges with a namesake                           | fixed  | Intended, as the save does; test in 1.1         |
