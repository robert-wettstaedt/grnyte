# Review

Status: clean (2027-01-01)

## Rounds

- Round 1: snapshot `3490e9fc839e13da67e218fbcadb5b035c8c95ce`. Reader: 3 major, 10 apply-notes. Grounding: 1 major, 7 apply-notes.

### Round 1, reader's paraphrases

**What this proposes:** The native Profile tab gets two sections below "Show more" of the recent sessions: "Open projects" and "Completed projects". Each is a title with a system menu for the order ("Recent" or "Sessions", one choice for both) over the existing route card, with at most six routes and "3 sessions" below each name. The sections appear only once the whole logbook is on the device and was read, and they follow local ascent changes at once, offline too. To carry them, the single footer of the ascent list becomes a list of keyed parts that fade and slide on their own, so that "Show more" no longer re-fades everything below it. "Show all" is a "not built yet" stub until the page of #1863 exists.

**How the existing system works, per this plan:** `useLogbook` gives the signed-in person's ascents by day from a live device read, but does not say whether the logbook is complete. The shared `deriveProjects` sorts routes into open and completed projects from those ascents, and `countedOf` turns the days into its input. `useRouteRows` reads the routes for a list of ids, and `RouteCard` draws the first six with placeholders, sliding rows and a "Show all" row. The Profile tab is one `AscentList` (a `FlatList`), whose one footer today is the "Show more" button, keyed by the day count so that it fades in anew after a press.

Both match the intent.

- Round 2: snapshot `9c723e6834bea9b1423833cb9b53f23547ef9422`. Reader: 1 blocker, 1 major, 2 apply-notes, 1 nit. Grounding: 2 blockers, 1 major. Both paraphrases match the intent.

- Round 3: snapshot `e898856e202a293947a474c5fd7212e9633da029`. Reader: clean. Grounding: 1 apply-note. Both paraphrases match the intent.
- After the clean round: the owner's four answers went into the design, the spec (the type icon in both sections) and the tasks, and the subtract and test-first passes into the head of `tasks.md`.

## Claims

Round 1, grounding: every claim about existing code holds. Two are `missing` from the snapshot by nature: what the two threads agreed (now a task, 3.8, that records it on #1863) and what issue 1849 asks.

## Findings

| #   | raised by         | file:line           | severity   | claim                                                                                                    | status | reason/evidence                                                                                                         |
| --- | ----------------- | ------------------- | ---------- | -------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------- |
| P1  | reader, grounding | tasks 3.3, design 3 | major      | `ProjectSection` reads by itself, so its loading and held stories cannot exist, and `gradeOf` is missing | fixed  | The section only draws; `useProjectSections` reads; `gradeOf` is a prop                                                 |
| P2  | reader, grounding | design 4            | major      | No state for a failed read of the routes; held rows never release                                        | fixed  | `settled` is answered or failed; two rows in the state table, a spec scenario, a fourth question                        |
| P3  | reader, grounding | tasks 1.2           | major      | `lint:unused` is red until something imports `useRouteRows`                                              | fixed  | The line goes in 3.5, with the import                                                                                   |
| P4  | reader            | design 3            | apply-note | A held row loses its sessions                                                                            | fixed  | `shownOf` holds projects and rows together, tested in 3.3                                                               |
| P5  | reader, grounding | .openspec.yaml      | apply-note | The findings file is tracked under `.agents/`                                                            | fixed  | Path changed in both places                                                                                             |
| P6  | reader, grounding | tasks 1.1           | apply-note | `whole` equals `missing() === 'gone'`                                                                    | fixed  | Reused, no new rule                                                                                                     |
| P7  | reader            | design 3            | apply-note | Where the types come from                                                                                | fixed  | `useOwnTypes()`, as the guidebook rule says                                                                             |
| P8  | reader            | design 3            | apply-note | The old "Show more" would fade out over the new days                                                     | fixed  | A part fades out only where it asks; checked in 3.2                                                                     |
| P9  | reader            | design 3            | apply-note | The view around the parts must stay flattened                                                            | fixed  | Said in design 3                                                                                                        |
| P10 | reader            | design 4            | apply-note | A listed route that is not on the device cannot occur                                                    | fixed  | Row removed                                                                                                             |
| P11 | reader            | design 1            | apply-note | The closest trigger is `usePickerRow.android`                                                            | fixed  | Named in design 3                                                                                                       |
| P12 | reader            | design 2, tasks 4.1 | apply-note | The questions come after the build                                                                       | fixed  | Asked with the plan; only what does not depend on the look, and option A for the first look, is built before the answer |
| P13 | reader            | design 3            | apply-note | The agreement and the stub are tracked nowhere                                                           | fixed  | Task 3.8 comments on #1863; CI refuses a release while the name is left                                                 |
| P14 | grounding         | design 3            | apply-note | Android cannot say a value                                                                               | fixed  | One description, "Sort by, Recent"                                                                                      |
| P15 | grounding         | tasks 1.3           | apply-note | The importer of `contributions` is not named                                                             | fixed  | Named in the task and the proposal                                                                                      |
| P16 | grounding         | tasks 3.3, 3.4      | apply-note | Two tested rules have no file                                                                            | fixed  | `profile/projects/sections.ts`; the folder has six modules                                                              |
| P17 | reader, grounding | design 3            | blocker    | `usePickerRow.android` has no text button; its `ListItem` takes the press (reopens P11)                  | fixed  | Compose's `TextButton` with `onClick`, as `SheetBar.android`                                                            |
| P18 | grounding         | design 3            | blocker    | No workflow runs `native-gaps.mjs` yet (reopens P13)                                                     | fixed  | Said as it is: once #1304 runs it; the comment on #1863 until then                                                      |
| P19 | reader, grounding | design 3, tasks 3.3 | major      | Nothing removes a section whose routes cannot be read (reopens P2)                                       | fixed  | `sectionsOf` takes the outcome of each read; tested in 3.3                                                              |
| P20 | reader            | design 3            | apply-note | An answered empty read held from before the first project                                                | fixed  | Held without a row takes the next at once, tested in 3.3                                                                |
| P21 | reader            | tasks 4.1           | apply-note | No task asks the questions before the build (reopens P12)                                                | fixed  | Task 2.0 asks, 4.2 applies the answers                                                                                  |
| P22 | reader            | .openspec.yaml      | nit        | `sync/read/**` is no longer touched                                                                      | fixed  | Removed                                                                                                                 |
| P23 | grounding         | tasks 4.2           | apply-note | `[you]` is only read under Discovered                                                                    | fixed  | The owner answered; the marker is gone                                                                                  |
