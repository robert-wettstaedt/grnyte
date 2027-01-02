# Plan review

Status: clean (2027-01-02, convergence stop after round 3)

## Round 1, snapshot f5188e71b3ee0abd06095e54b4a7778007dbf195

Claim table: every claim about existing code holds, but two: "the older steps stay as they were" (redo steps are lost,
#P8) and "its signature was always that of `captured`" (#P6).

**What this proposes.** A save in the topo editor reads a line that is in the captured set but not in the drawing as removed, and the server deletes it. The plan closes two ways this happens without anyone removing a line. First, when a save follows a refusal, `rebase` lays every undo and redo step on the device's current lines, not only the drawing, and adds no step of its own. Second, a route deleted in the editor is hidden through a `deleted` set instead of being stripped from the stored lines. The snackbar's Undo then brings its line, redraw and steps back through a new `restoreRouteEverywhere`. No look, text, URL or server contract changes.

**How the existing system works, per this plan.** `TopoEditor` is a drawing session shared by both apps. Per photo it holds the captured lines (from the first edit or last save), the drawing, the undo and redo steps as whole line sets, the last saved signature and a gesture's snapshot. A save sends each route whose line differs between captured and drawing. After a refusal, `rebase` lays the touched routes on the device's lines and captures those, but leaves the older steps as they were. `removeRouteEverywhere` strips a deleted route from everything except captured, so a restored route looks erased. The web edit page is the only caller, and the native app has no editor yet.

## Round 2, snapshot 2b4ac6976907174720f99f8601d98aea35b570b1

Claim table: every claim in the changed lines holds, but "the line then shows once that photo's changes are saved" (#P10).

**What this proposes.** A save in the topo editor treats a line that is captured but missing from the drawing as removed, and the server deletes it. The plan closes two ways this happens although nobody removed the line. After a refused save, `rebase` lays the drawing, every undo and redo step and a running gesture's snapshot on the device's lines, pushes no step of its own and drops `saved`. When a route is deleted in the editor, its line also leaves the captured lines and is kept aside in `removed`. The snackbar's Undo puts it back through a new `restoreRouteEverywhere`: the captured line into `captured`, the drawn one into the drawing and every step. No look, text, URL, table or mutator changes.

**How the existing system works, per this plan.** `TopoEditor` is a drawing session in the shared package, used so far only by the web edit page. Per photo it holds the lines at the first edit or last save (`captured`), the drawing (`docs`), undo and redo steps as whole line sets, the signature last saved and a gesture's snapshot. A save sends each route whose line differs between captured and drawing. After a refusal, `rebase` lays the touched routes on the device's lines and captures those, but leaves older undo steps as they were and loses the redo steps. Deleting a route strips it from everything except `captured`, so after a restore the next save removes its line.

## Round 3, snapshot 9522811cdc422ac258e51f69284a3880e430c20f

Claim table: every claim in the changed lines holds; that drive 2's second save is refused was not assured (#P14).
Both paraphrases match round 2's, with the case of an ended drawing added.

The only findings above `apply-note` are two majors on round 2's fixes. Neither changes the intended behaviour, the
approach or the tasks: one brings the spec's wording in line with decision 2, the other says how the drive gets its refusal.

## Findings

| #   | raised by         | where                                  | severity   | claim                                                                                                                        | status     | reason                                                                                             |
| --- | ----------------- | -------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------- |
| P1  | reader            | design decision 2                      | major      | Undo or redo while the line is hidden moves the drawing to a step without it, and the save after the restore erases it       | fixed      | decision 2 replaced: the line is kept aside and put into every step; spec scenario and tests added |
| P2  | reader            | design decision 2                      | major      | A route deleted before the photo's first edit is missing from the drawing after the restore                                  | fixed      | nothing is erased; spec narrowed to photos with changes, limit written in design and Non-goals     |
| P3  | reader            | design "Verification"                  | major      | The drive passes on today's code, and the refusal is not driven                                                              | fixed      | both drives start with a change; the refusal is driven with two sessions                           |
| P4  | reader            | design decision 2                      | major      | A restored line's unsaved changes vanish when the device catches up with an earlier save                                     | fixed      | `saved` is dropped in that case, with a test                                                       |
| P5  | reader            | design decision 2                      | apply-note | The steps must keep the line through a rebase                                                                                | fixed      | gone with the new decision 2                                                                       |
| P6  | grounding, reader | design decision 2                      | blocker    | `saved` was not always the signature of `captured`: `rebase` moves `captured` alone                                          | fixed      | said in decision 2; task 2.1 comes after 1.1                                                       |
| P7  | reader            | design "Tests"                         | apply-note | The page test must edit first and call the mocked `onUndo`                                                                   | fixed      | written in "Tests"                                                                                 |
| P8  | grounding         | design "Context"                       | nit        | `rebase` loses the redo steps today                                                                                          | fixed      | said in "Context" and decision 1                                                                   |
| P9  | grounding         | design                                 | nit        | Reads and writes are not named as streams and mutators                                                                       | fixed      | said in decision 3                                                                                 |
| P10 | grounding         | proposal "Non-goals"                   | blocker    | A line that arrives meanwhile does not show after a save: the drawing stays, as the device never matches it                  | fixed      | wording corrected in proposal and design                                                           |
| P11 | grounding, reader | `session.test.ts`, third test          | major      | It expects the steps to take the restored line back, against decision 2                                                      | fixed      | the test's end now expects the redraw to stay                                                      |
| P12 | grounding, reader | design "Verification"                  | major      | Drive 2 ends the drawing with the second save, so Undo has nothing to undo (reopens #P3)                                     | fixed      | the second save is refused too; proposal says when the fault shows                                 |
| P13 | reader            | spec "Undo steps end with the drawing" | major      | The spec promises the unsaved changes back even when a save or a discard ended the drawing between the deletion and its undo | fixed      | spec, decision 2 and Non-goals name that case; task 2.1 tests it                                   |
| P14 | grounding, reader | design "Verification"                  | major      | Live sync brings the second redraw before the second save, which is then accepted                                            | apply-note | the first session's sync stream is held before the second redraw                                   |
| P15 | grounding, reader | spec "Undo steps end with the drawing" | major      | The spec promises the line back where a new drawing began before the Undo; decision 2 shows it only after that drawing       | apply-note | the spec, the Non-goal and decision 2 now name the case alike                                      |

Apply note, after the code review: `saved` became a set instead of being taken again on each delete and restore.
