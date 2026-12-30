# Plan review

Status: clean (2026-12-30)

## Round 1, snapshot 5b563b18e64ffcc938f0b1c7aabef1d1786e89a2

**What this proposes** (reader): Route rows in three native lists (a block's routes, the search results, a topo's routes) get the
icon for the signed-in person's best result on that route, before the grade. A screen reader says it in words the app already has.
One app-wide live read of the reader's own ascents supplies it as a map from route to type. The icon fades when that result
changes, also offline, but not when a row is merely built or scrolled to. There is no new copy, table or remote.

**How the existing system works, per this plan** (reader): `RouteMarks` already draws an optional type icon beside the grade and
stars. `routeLink` wraps it for card rows and speaks the type. `ResultRow` uses `RouteMarks` directly, and `TopoRouteRow` has its own
grade pill and no stars. The map filter already reads the reader's ascents with `OWN_ASCENTS_SQL`, and a queued ascent is in the
same table at once. `watchOnce` keeps one watch per open database and statement, so later pages have the answer in their first
render. The shared `ascentStatusByRoute` ranks repeat, flash, redpoint, attempt.

**Claims about existing code** (grounding): all hold at the snapshot except P1 and P6.

| #   | Raised by         | Where                        | Severity   | Claim                                                                  | Status | Reason                                                |
| --- | ----------------- | ---------------------------- | ---------- | ---------------------------------------------------------------------- | ------ | ----------------------------------------------------- |
| P1  | grounding         | proposal.md:20               | blocker    | The feed's rows do have an icon in the PWA, for the entry's own ascent | fixed  | Reason corrected, scope the same                      |
| P2  | reader, grounding | native-place-rows/spec.md:52 | major      | The rule for screen readers does not fit a topo's row                  | fixed  | Rule limited, own requirement in `topo/native-viewer` |
| P3  | reader            | tasks.md:30                  | major      | Landscape, tablet and foldable are missing                             | fixed  | In 3.2                                                |
| P4  | reader            | design.md:24                 | apply-note | `changedRows()` exists in the shared package                           | fixed  | Named in the design                                   |
| P5  | reader            | design.md:16                 | apply-note | A map built in the snapshot draws without end                          | fixed  | In the design                                         |
| P6  | grounding         | design.md:22                 | apply-note | An unknown type already reads as an attempt                            | fixed  | Aligned                                               |
| P7  | reader, grounding | tasks.md:9, :19              | apply-note | Two tests need their import and stand-in changed                       | fixed  | In 1.1 and 2.2                                        |
| P8  | reader            | design.md:36                 | apply-note | The guideline pages belong in a table                                  | fixed  | Table added                                           |
| P9  | grounding         | tasks.md:25                  | apply-note | The check of 2.5 cannot fail                                           | fixed  | Names the entry                                       |
| P10 | reader            | .openspec.yaml:11            | nit        | A path no task touches                                                 | fixed  | Removed                                               |
| P11 | reader, grounding | tasks.md:16                  | apply-note | The leaving icon may cross the grade                                   | fixed  | In the design and in 2.1                              |

## Round 2, snapshot c6725b6c025a4677f92dd059a5e38b50a79e04a3: clean

**What this proposes** (reader): Route rows in three native lists (a block's routes, the search results, a topo's routes) get an
icon before the grade for the signed-in person's best result on that route. A route they never logged gets neither an icon nor a
gap. A screen reader says the result before the grade in words the app already has, and the topo's row gets its own requirement
with the line number first. One live read for the whole app supplies a map from route to type. The icon fades when the logbook
changes, also offline, but not when a row is built or scrolled to.

**How the existing system works, per this plan** (reader): As in round 1. `watchOnce` emits on every write to the table today, and the
shared `changedRows()` would stop that.

P1 to P11 are confirmed.

| #   | Raised by | Where        | Severity   | Claim                                                             | Status     | Reason    |
| --- | --------- | ------------ | ---------- | ----------------------------------------------------------------- | ---------- | --------- |
| P12 | reader    | design.md:34 | apply-note | A mark that stays mounted without a type keeps its parent's `gap` | apply-note | Under 2.1 |
