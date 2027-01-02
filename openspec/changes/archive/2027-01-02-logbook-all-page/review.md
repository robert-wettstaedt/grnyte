# Plan review

Status: clean (2027-01-02, convergence stop after round 2)

## Rounds

- Round 1: snapshot `4fca967b59d0d5bf19cdfd73eccdc4e1e9acb6b1`. 6 findings above apply-note, all fixed; 4 apply notes; 2 nits.

- Round 2: snapshot `149fb5d4de8fe2038ef43b394c7a67c58db45b75`. All fixes confirmed. Two majors on round 1's fixes (#P13, #P14), fixed in the
  artifacts without another round; the paraphrases matched the intent again.

### Round 1, the reader's paraphrases

**What this proposes.** The native profile keeps showing the six latest days with ascents. Instead of growing with "Show more", the list ends in a
row "Show all N". That row opens a new page, `/profile/list/sessions`, titled "Sessions", with every day newest first in a FlashList under a count
line. Rows there open, edit and delete in place as on the profile, and "back" keeps the scroll position. `MoreDays` goes. `SeeAllRow` gains a
standalone form, and the shared `CellsContext` is generalised so the new list can reuse `PlaceCell` and slide rows when one opens.

**How the existing system works, per this plan.** `useLogbook` reads the signed-in person's ascents live from the device, grouped by day, with a
state (rows, loading, empty, not downloaded, failed). `dayItems` turns days into heading and row lines. `LogbookList` draws them through
`AscentList`, a `FlatList` that also draws placeholders, notices and the footer with the project sections. The long lists of places and routes are
FlashLists. Their cells (`PlaceCell`) are keyed by row, and `useArrivals` and `useSlide` move rows that come, go or shift. The other profile lists
already have "Show all" pages under `/profile/list/`.

Both match the intent.

## Claims

Round 1, grounding: every claim about existing code holds. Two with a condition, both now in the plan: "Show all" fades out only with
`leaves: true` (#P7), and `onRoute` comes from the page (#P8). The frame figure of #1812 is not in the repo outside the archive.

## Findings

`#n | raised by | file:line | severity | claim | status | reason/evidence`

- #P1 | grounding, reader | tasks.md (1.3, 1.4) | major | The links test and the type check cannot pass before the route file and the caller exist | fixed | The page comes first (1.3 holds the links test), the prop and its caller are one task (2.2)
- #P2 | grounding, reader | specs/logbook/profile-projects/spec.md | major | A second requirement still names "Show more" | fixed | "The profile lists open and completed projects" is MODIFIED
- #P3 | grounding, reader | design.md, section 4 | major | No table of the guidelines | fixed | Table added, with where each page was opened
- #P4 | reader | specs/logbook/own-profile/spec.md | major | "66 sessions" counts days, but a session is a climber, a route and a day (`CONTEXT.md`) | fixed | The row and the count line count ascents
- #P5 | reader | design.md, section 3 | major | A total shows before the whole logbook has arrived | fixed | The number shows only once `whole`; "Show all" without a number and a placeholder until then, with scenarios
- #P6 | reader | design.md, section 5; tasks.md | major | The unproven slide has no trial task and no written fallback | fixed | Task 1.1 is the trial and holds the fallback
- #P7 | grounding | design.md, section 5 | apply-note | The footer part needs a fixed key and `leaves: true` | apply-note | Under task 2.2
- #P8 | grounding | design.md, section 1 | apply-note | `onRoute` comes from the caller | apply-note | Under task 1.3
- #P9 | reader | design.md, section 3 | apply-note | The loading page has no count line, so the first heading would move | apply-note | Under task 1.3
- #P10 | reader | tasks.md (i18n) | apply-note | `profile_sortSessions` already reads "Sessions" | apply-note | Under task 1.2
- #P11 | grounding | design.md, section 1 | nit | The frame figure has no source in the repo | nit | It names #1812, where it was measured
- #P12 | grounding | proposal.md | nit | No "Non-goals" heading, tables not named | fixed | Heading and tables added
- #P13 | grounding, reader | design.md, section 3; specs/logbook/own-profile/spec.md | major | The count's placeholder stays forever offline or after a failed read | fixed | `derived(count)`: placeholder only while loading, no count line when it cannot come; scenario "Offline with a part"
- #P14 | grounding, reader | tasks.md (1.1) | major | The first fallback needs files outside the paths, the second breaks the motion requirement | fixed | One fallback, which names the requirement and scenario to change
- #P15 | grounding, reader | design.md, section 3 | nit | "Neither the days nor the rows are sessions" against `CONTEXT.md` | fixed | Reworded
- #P16 | reader | design.md, section 4 | nit | The NN/g cell turned the source round | fixed | Reworded
- #P17 | grounding | proposal.md | nit | The tables of `LOGBOOK_SQL` were not complete | fixed | `users` and the video streams added
