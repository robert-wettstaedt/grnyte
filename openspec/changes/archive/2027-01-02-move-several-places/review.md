# Plan review

Status: clean (2027-01-02, by the convergence stop: round 2 found only majors on round 1's fixes, written as apply notes)

After the review the owner added "Select all" with the look (`design.md`, "Look"; task 2.13). The code review covers it.

## Rounds

- Round 1: snapshot `34f4f421e20a868c817fc25612b8838cb36d6678`
- Round 2: snapshot `2bf571c86accd5e8883854bbb214f33850f37c06`. The reader's paraphrase matched again: the move page's own bar at the list's bottom, the selection in `PlacesProvider` per visit, ids comma-separated in the existing route, one queue entry and one Undo.

### Round 1, the reader's paraphrase

**What this proposes**

- A maintainer can switch the list of an open area, sector or block to ticking rows. The switch is "Select"/"Done" at
  the heading's end, or a long press on Android.
- A floating button, "Move 3 to…", opens the existing move page for the ticked rows. Their ids go comma-separated in the
  existing route.
- The move page's rules, its question about topo lines, its save and its Undo are widened from one id to a list. One
  queue entry and one Undo cover all of them.
- Selecting ends by itself once no ticked row is left in the list. It also ends with Done, with Android's back, or when
  another place opens.

**How the existing system works, per this plan**

- All three lists are the one `PlaceList`, a FlashList of `CardRow`, filled by `insideOf`. Its heading shows only a count.
- The native move page of issue 1995 takes one id through `READ_MOVING`, `rules.ts`, `useMove` and `storeMove`.
- The shared `areasMove`, `blocksMove`, `routesMove` and `offBlockLinesOnDevice`, and the three mutators, already take lists.
- The PWA already has the select mode, with `SelectToggle`, `Selectable` and `BulkMove`.

Both match what was meant.

## Claims

Round 1, grounding: every claim about existing code holds, except these.

| Claim                                              | Result                                |
| -------------------------------------------------- | ------------------------------------- |
| `PlacePage` is one per visit                       | contradicted                          |
| `AGENTS.md` "Long lists" warns of a `Host` per row | missing                               |
| `RouteActions` uses `openForm`                     | contradicted                          |
| The deep link tests need no change                 | holds, but no test has a comma        |
| The heading gets only the count                    | holds; a block's routes have no count |

## Findings

| #   | raised by         | file:line      | severity   | claim                                                                                                           | status     | reason/evidence                                                                                                    |
| --- | ----------------- | -------------- | ---------- | --------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------ |
| P1  | grounding, reader | design.md:34   | blocker    | The selection in `PlacePage` is lost when the iOS sheet leaves for the move page                                | fixed      | holds (`places.tsx:179,208`, `explore/place.tsx:44`): it lives in `PlacesProvider` now, design "Options checked" 6 |
| P2  | grounding, reader | design.md:34   | blocker    | Android draws every visit in one `PlacePage`, iOS keeps earlier ones mounted: another place keeps selecting     | fixed      | holds (`PlaceStack.android.tsx:53`): the provider drops it with the visit in front; spec scenario "Another place"  |
| P3  | grounding, reader | design.md:42   | major      | A `BackHandler` of its own loses to, or wins over, the wrong listener after a move page                         | fixed      | holds (`PlaceStack.android.tsx:22`): the stack's listener asks the selection first; task 2.10 checks both cases    |
| P4  | grounding         | design.md:65   | major      | A row made on this device changes its number with the upload and drops out of the selection silently            | fixed      | holds partly: numbers stay, as in the PWA; the tick goes visibly and the count falls, stated in design "Selection" |
| P5  | grounding, reader | design.md:65   | major      | `where nid in (…)` loses the order of several blocks, and no test sees it                                       | fixed      | holds: the key's order is kept, task 1.2 has the case                                                              |
| P6  | grounding, reader | design.md:134  | major      | The button's place in the sheet is a risk without a decision or an early task; on Android it is off screen      | fixed      | holds (`useBuildUp.ts:4`): design "Options checked" 8, task 2.1 first, spec scenario "The sheet at half height"    |
| P7  | grounding, reader | tasks.md:15,18 | major      | Tasks 2.2 and 2.5 hold several edits each                                                                       | fixed      | holds: split into 2.3 to 2.10                                                                                      |
| P8  | reader            | design.md:87   | major      | The Look pick comes after the build of group 2                                                                  | fixed      | holds: task 2.0 before group 2; group 1 does not depend on it                                                      |
| P9  | reader, grounding | design.md:24   | major      | The rule cited against the native checkbox does not exist                                                       | fixed      | holds: the native pair is tried first (task 2.2), a drawn mark needs that trial as its reason                      |
| P10 | reader            | design.md:46   | apply-note | `SelectBar` repeats `move/Destination.tsx`                                                                      | fixed      | holds: no `SelectBar`; `Destination` is used as it is, with a text while nothing is ticked (`moves_selectFirst`)   |
| P11 | grounding         | tasks.md:9     | apply-note | `ui/refusals/refusedPlace.test.ts` calls `storeMove` and is in no task                                          | fixed      | task 1.3 and `x-paths`                                                                                             |
| P12 | grounding, reader | design.md:69   | apply-note | "as `RouteActions` does" misleads: it uses `router.navigate`                                                    | fixed      | `openForm` for all three kinds                                                                                     |
| P13 | grounding         | tasks.md:17    | apply-note | `routeLink` is in no task                                                                                       | fixed      | task 2.7                                                                                                           |
| P14 | reader            | design.md:39   | apply-note | `gone` ends selecting while the rows are not read yet                                                           | fixed      | design "Selection", test case in task 2.3                                                                          |
| P15 | reader            | spec.md:6      | apply-note | A block's routes have no count: "beside the count" does not hold there                                          | fixed      | spec: "after the count where there is one"                                                                         |
| P16 | grounding         | design.md:62   | major      | Disputes P4: a row renumbered while the move page is open is left behind silently                               | apply-note | holds: `Moving` carries uuids and `useMove` reads again by them; note under task 1.2                               |
| P17 | grounding, reader | design.md:29   | major      | `Destination` "as it is" paints the page color on glass, adds the window's insets and cross-fades on every tick | apply-note | holds (`Destination.tsx:35,38,63`): modified in task 2.1, note there                                               |
| P18 | grounding         | tasks.md:20    | major      | Nothing verifies that another place ends selecting                                                              | apply-note | holds: note under task 2.9                                                                                         |
| P19 | reader            | design.md:46   | major      | The second way for the button's place breaks the spec by its own description                                    | apply-note | holds: not taken; the fallback is the resting height, else stop and ask; note under task 2.1                       |
| P20 | reader            | design.md:55   | apply-note | Every row moved: `insideOf` answers `undefined`, `gone` is never asked, Undo brings rows back ticked            | apply-note | note under task 2.3                                                                                                |
| P21 | reader            | design.md:159  | apply-note | The line on the open merge form is stale                                                                        | apply-note | note under task 4.1                                                                                                |
| P22 | reader            | design.md:31   | apply-note | Count and "Select" as two children spread apart                                                                 | apply-note | note under task 2.5                                                                                                |
| P23 | reader            | design.md:107  | apply-note | The Look gate is looser than "Look first"                                                                       | apply-note | note under task 2.0                                                                                                |
| P24 | grounding         | tasks.md:23    | apply-note | Task 2.9 uses a key that 2.12 adds                                                                              | apply-note | note under task 2.9                                                                                                |
