# Plan review

Status: clean (2026-12-23)

Round 1: 5ac4140e72227b5dab9ef57c513386ba87def5a6

Round 2: 779134d05eabd0dc4af939b44980f5019066bde6 (both reviewers paraphrased the plan as in round 1; no gap)

Round 3: 7a6a28bf436894c76168a1c33f563a5bebfd6e0c, clean

Round 4: 304253d6f6b734b343f3dd362e25489f256635dd

Round 5: 2c72666fbd17b0334226b93ecae4eec3447216ba (both reviewers resumed, on the diff only)

Round 6: 33ce86acdcfeebbb605c98b20fb4807f35121752, clean

## Paraphrases, round 1

**What this proposes.** The map stops being a temporary page and becomes the Explore tab's page. Its hand-drawn controls are replaced by platform ones: one row of search and filter, zoom as an accessibility action, a glass or Material layers button, sheets with Expo UI's form controls. The row leaves when a place opens unless search text, a filter or focus keeps it.

**How the existing system works.** `app/map.tsx` shows `temp/map/MapScreen.tsx`, which draws a search pill, a note and a stand-in place sheet over `MarkerMap` with its zoom and layers buttons. Data comes from live queries on the local database. The sheets are router form sheets on `SheetPage`, and the filter is a draft until Apply.

## Findings

| #    | raised by         | file:line        | severity   | claim                                                                                  | status     | reason                                                                        |
| ---- | ----------------- | ---------------- | ---------- | -------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------- |
| #P1  | reader, grounding | design.md:97     | blocker    | seven modules per folder is no lint error                                              | fixed      | design 6 says it is prose only                                                |
| #P2  | grounding, reader | design.md:12     | major      | the layout breaks the seven-module rule                                                | fixed      | tree in design 5; `button/`                                                   |
| #P3  | reader, grounding | tasks.md         | major      | no task brings develop in or splits modules with several components                    | fixed      | task 4.1; `start/` and `map/markers/` come with the rebase                    |
| #P4  | reader            | tasks.md:67      | major      | native-look spec still gives the pill the dismiss                                      | fixed      | task 7.2, x-paths                                                             |
| #P5  | reader            | design.md:9      | major      | the same place link works once                                                         | fixed      | design 1, two scenarios, task 2.3                                             |
| #P6  | reader            | design.md:54     | major      | MapLibre's own zoom bypasses the camera rules                                          | fixed      | design 3, task 1.3, spec                                                      |
| #P7  | reader, grounding | design.md:103    | major      | Android sheet risk misread and tried late                                              | fixed      | risk rewritten, task 4.3, 7.2                                                 |
| #P8  | reader            | design.md:74     | major      | the filter sheet has no Close                                                          | fixed      | design 5, spec                                                                |
| #P9  | reader            | design.md:76     | major      | no buildable search for Android's climbers page                                        | fixed      | design 5: pill field above the list                                           |
| #P10 | grounding         | tasks.md:36      | major      | `expo install --check` cannot pass                                                     | fixed      | task 4.2                                                                      |
| #P11 | grounding         | tasks.md:19      | major      | stories missing or crashing                                                            | fixed      | the screen is a route; `NO_LOOK` for the row; stories named                   |
| #P12 | grounding         | design.md:12     | major      | who renders the place sheet                                                            | fixed      | the route does                                                                |
| #P13 | grounding         | design.md:68     | major      | files not marked                                                                       | fixed      | design 5                                                                      |
| #P14 | both              | several          | apply-note | stories, message order, subtitle, insets, worklets, reduced motion, labels, documents  | fixed      | folded into design and tasks                                                  |
| #P15 | both              | design.md:50     | blocker    | `react-native-worklets` is installed                                                   | fixed      | reason replaced                                                               |
| #P16 | both              | design.md:123    | blocker    | what `develop` has was described wrongly                                               | fixed      | design 6 lists it by branch                                                   |
| #P17 | reader            | tasks.md:38      | major      | the rebase comes after sections that use what it brings                                | fixed      | it waits for the branches below; design 6 says what each part uses until then |
| #P18 | reader, grounding | design.md:97     | major      | ClimberList's search is one file with two platforms' controls                          | fixed      | `ClimberSearch` pair, task 5.7                                                |
| #P19 | reader, grounding | design.md:102    | major      | `map/` stays over seven modules                                                        | fixed      | `map/sheet/`; the rest predates this change                                   |
| #P20 | grounding         | design.md:134    | major      | the Android fallback cannot hold a `FieldGroup`                                        | fixed      | `Column` in the fallback                                                      |
| #P21 | both              | several          | apply-note | inset through `BaseMap`, repeated request, selected modifier, messages task, 7.1 check | fixed      | folded in                                                                     |
| #P22 | reader            | tasks.md:38      | apply-note | `Action` in `FilterSheet` fails the lint rule at 4.1                                   | apply-note | task 4.1                                                                      |
| #P23 | both              | tasks.md:76      | apply-note | which text is the filter button's                                                      | apply-note | task 8.1                                                                      |
| #P24 | reader            | design.md:48     | major      | iOS hides the filter button during a search, the spec has it always                    | fixed      | exception and scenario in the spec                                            |
| #P25 | reader            | design.md:101    | major      | number and bars while reads run or routes are not synced                               | fixed      | design 5, scenario, task 5.5                                                  |
| #P26 | reader, grounding | design.md:151    | major      | reduced motion of the iOS row stated, never tried                                      | fixed      | task 2.8 with a fallback                                                      |
| #P27 | grounding         | design.md:110    | major      | no way named to keep a slanting drag from the sheet                                    | fixed      | task 4.5 before the form, with a fallback                                     |
| #P28 | reader            | design.md:102    | apply-note | every touch move makes a new draft                                                     | fixed      | design 5: the filter without a range stays the same object                    |
| #P29 | both              | several          | apply-note | `fixture`, `picked`, module count, catching a handle                                   | fixed      | moved; tasks 5.4, 5.5; design 5                                               |
| #P30 | reader            | design.md:108    | blocker    | the number does not wait for routes when no choice needs them                          | fixed      | design 5, two scenarios, task 5.5                                             |
| #P31 | both              | design.md:120    | apply-note | the gesture package's cost, and Android's touches                                      | fixed      | design 5, task 4.5                                                            |
| #P32 | reader            | `GradeTrack.tsx` | apply-note | a quick move there and back leaves the handle one grade off                            | fixed      | the check is gone; the stable filter makes it needless                        |
