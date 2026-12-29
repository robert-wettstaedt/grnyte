# Plan review

Status: clean (2026-12-29)

Round 1: snapshot 8dbc4d5977c3f55234601dda47cc0b964d9613b0

Round 2: snapshot ac07c50c9e19604ecddbdf58058035be2cede2e4, P1, P2, P4, P6 to P8 confirmed, clean

## Paraphrase, round 1

**What this proposes.** Four web-only rules (a route's one ascent type, routes per grade, open and completed projects, ascents per day) move with their tests to `packages/shared`, so both apps count the same. The native app gets a live read, `useRouteRows(ids)`, unused for now. It returns rows in the order asked, with the photo and the route's line, and tells "no photo" from "may still come". `countedOf` flattens the native logbook for the rules. Nothing visible changes.

**How the existing system works.** The web derives its profile sections with pure functions over ascent rows, and `accolade.ts` builds the feed card's claim on the project rule. Native reads synced tables on the device with SQL through `useRead`/`useSynced`. `logbookState` turns a read into one of five states, and `toposIn`/`toposOf` give a block's topos with one route's lines.

## Paraphrase, round 2

**What this proposes.** Four pure counting rules (one ascent type per route, routes per grade, open and completed projects, ascents per day) move with their tests from the web app to `packages/shared`, so both apps count the same. The native app also gets `useRouteRows(ids)`, a live device read. It returns routes in the caller's order with place, grade, stars and photo with line, and it separates "no photo" from "photo may still come". A small `countedOf` flattens the native logbook for the rules. Nothing visible ships; #1847 to #1849 and #1854 will use it.

**How the existing system works.** The rules live in the web's `type/status.ts`, `summary/stats.ts`, `summary/projects.ts` and `summary/sessions.ts`, and feed the profile, the route lists and the feed card's claim. The native app reads synced tables live through `useRead` (over PowerSync's `useQuery`), which keeps older rows while a new query runs. `useSynced` says whether the guidebook has arrived, and `logbookState` turns this into five list states. The native logbook holds its route as an object, and a block's topos come from `toposIn`/`toposOf`.

## Claims, round 1

All claims about existing code hold, except the one of P1.

## Findings

| #   | raised by         | file:line                     | severity   | claim                                                                                                       | status     | reason/evidence                                                                                    |
| --- | ----------------- | ----------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------- |
| P1  | reader, grounding | design 4                      | blocker    | `best` is not decided by `synced`, and `synced` alone calls a route drawn on none while older rows are held | fixed      | design 4: the record says whether it was read after the guidebook arrived; spec scenario; task 2.4 |
| P2  | reader            | tasks 1.4                     | major      | `dayCounts` has no requirement and no named user                                                            | fixed      | The issue names it for the calendar: proposal names #1854, spec has the requirement                |
| P3  | reader, grounding | tasks 1.1, 1.2, 1.4, 2.1, 2.3 | apply-note | Not every importer is named                                                                                 | apply-note | 1.1 corrected, notes at 2.1 and 2.3                                                                |
| P4  | reader            | tasks 1.2, 1.4                | apply-note | Tests of rules that move unchanged start green                                                              | fixed      | tasks, first paragraph                                                                             |
| P5  | reader            | tasks 2.2                     | apply-note | `lint:unused` may report `countedOf`                                                                        | apply-note | task 2.2                                                                                           |
| P6  | reader            | design 2                      | apply-note | The four types exist in the shared package                                                                  | fixed      | design 2: derived from `ascentActionSchema`                                                        |
| P7  | reader, grounding | .openspec.yaml                | nit        | `CONTEXT.md` is in `x-paths` without a task, "grade pyramid" is not explained                               | fixed      | removed, explained in the proposal                                                                 |
| P8  | grounding         | tasks 2.6                     | apply-note | No way to verify                                                                                            | fixed      | task 2.6                                                                                           |
| P9  | reader, grounding | design 4                      | apply-note | The comparator must compare the record's arrival, or a route without a photo waits for good                 | apply-note | task 2.5                                                                                           |
