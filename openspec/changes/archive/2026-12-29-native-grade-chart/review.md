# Plan review

Status: clean (2026-12-29)

Round 1: snapshot b1b22bb26daf50be64c3d99e6a16be83ed525221. Reader and grounding, both read only.
Round 2: snapshot c600be4d604a92d351956b01556bb70e8b67eb8b. The same two.
Round 3: snapshot 8a5ad6af35d13849a8f3e6d6a8b27bf2776f5cd2. The same two. What was left was one wrong sentence and apply-notes.

## Paraphrases

**Round 1, what this proposes:** The bars that show a route's grade votes become a reusable chart in `route/chart/`. The votes card uses it now, and
the grade pyramid on the profile page (#1848) will use it later. The caller supplies the count that fills the height and the screen
reader's words, holds the selection, and learns every stored grade behind the chosen bar. Crowded numbers are thinned out together with the
grade badges. A tap takes the nearest bar with a count, and a sideways slide chooses the bar where the finger lifts. Height, range and number
changes are animated, except with reduced motion.

**Round 1, how the existing system works:** `GradeVotes` is a card that holds the selected bar, builds its columns with `columnsOf` and draws them with
`VoteBars` and `VoteBar`. `VoteCount` in the heading shows all votes or those of the selected bar. `columnsOf` gives one column per grade of the
reader's scale, from the lowest to the highest with a count, and at least five. In the V scale one column can cover two stored grades. `badged` spaces
the badges evenly, counted from the tallest bar, when they do not all fit. Nothing is read or written.

**Round 2, what this proposes:** The bars of a route's grade votes move from `route/votes/` to `route/chart/` and become one chart. The votes card uses it
now, and the profile's grade pyramid (#1848) will use it later. The parent passes the count that fills the height and the words for a screen
reader, holds the selection, and learns all stored grades behind the chosen bar. A tap takes the nearest bar with a count, or clears the
selection if that bar is already selected. A sideways slide previews bars and reports once, when the finger lifts. Numbers thin out together
with the grade badges, and changes to counts or range are animated unless reduced motion is on.

**Round 2, how the existing system works:** `GradeVotes` holds the selected bar, gets its columns from `columnsOf` and draws them with `VoteBars` and
`VoteBar`. `VoteCount` shows all votes or those of the selected bar. `columnsOf` answers one column per grade name, from the lowest to the highest
with a count and at least five, so V3 can stand for 6A and 6A+. `badged` spaces the badges evenly from the tallest bar when not all fit. Today
every bar shows its number, an empty column takes no tap, and nothing is read or written.

**Round 3, what this proposes:** The bars of a route's grade votes move from `route/votes/` to `route/chart/` and become one chart. The votes card uses it
now, and the profile's grade pyramid (#1848) will use it later. The parent passes the count that fills the height and the screen reader's words,
holds the selection, and learns every stored grade behind the chosen bar. A tap takes the nearest bar with a count or clears the selected one.
A sideways slide previews bars and chooses once, on lift. Numbers thin out with the badges, and changes are animated unless reduced motion is on.
On Android a new `SlideArea` puts a gesture root around the route page's `ScrollView`, so that a slide drifting up is not taken by the page.

**Round 3, how the existing system works:** `GradeVotes` holds the selected bar, builds columns with `columnsOf` and draws them with `VoteBars` and `VoteBar`.
`VoteCount` shows all votes or those of the selected bar. `columnsOf` gives one column per grade name between the lowest and highest counted grade, at
least five, so V3 can stand for 6A and 6A+. `badged` spaces the badges evenly from the tallest bar. The pages above the chart have no
`GestureHandlerRootView`; the viewers, the welcome page and the map's filter bring their own. Nothing is read or written.

## Claims

Round 1 checked 21 claims about existing code: 19 hold, none is contradicted. "The route's page does not change" was unproven (P2, P6), and the
guideline pages and issues lie outside the repository. Round 2 checked 17 new ones: 14 hold, one held on iOS only (P13), two cannot be checked by reading.

## Findings

| #   | Raised by | Where                            | Severity   | Claim                                                                                                                | Status   | Reason                                                                                                                             |
| --- | --------- | -------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| P1  | both      | votes delta                      | major      | The main spec asks for a number at each bar and for the tallest bar's grade always                                   | fixed    | Requirement modified, both limited to room and to no selection                                                                     |
| P2  | both      | design, Touch; tasks 3.2         | major      | iOS 26 goes back with a swipe anywhere on the page                                                                   | fixed    | Measured: the slide wins. Design, spec and task 3.2 say so                                                                         |
| P3  | grounding | design, Touch against both specs | major      | Tap on an empty place beside the selected bar: clear or choose                                                       | fixed    | It clears, stated in both specs with a scenario                                                                                    |
| P4  | both      | chart spec                       | major      | At least five places is missing                                                                                      | fixed    | Added with a scenario                                                                                                              |
| P5  | reader    | design, Guidelines               | major      | Table of guideline pages with links is missing                                                                       | fixed    | Added                                                                                                                              |
| P6  | both      | design, Touch                    | apply-note | The gesture needs a `GestureHandlerRootView`                                                                         | fixed    | Inside `GradeBars`, in the design                                                                                                  |
| P7  | reader    | design, props                    | apply-note | `loading` has no user in this change                                                                                 | rejected | #1844 lists its story in scope, and #1848 needs the chart's height. The design names both                                          |
| P8  | reader    | design, motion                   | apply-note | Badges and numbers would fade in when the chart appears                                                              | fixed    | Drawn once the width is known                                                                                                      |
| P9  | reader    | design                           | apply-note | The comparison with the web app is missing                                                                           | fixed    | Table added                                                                                                                        |
| P10 | grounding | tasks 1.3                        | apply-note | `FONT_LADDER` exists                                                                                                 | fixed    | The fixture only adds counts                                                                                                       |
| P11 | grounding | tasks 3.2                        | apply-note | The interrupted slide is not checked                                                                                 | fixed    | Added                                                                                                                              |
| P12 | grounding | tasks 1.1                        | apply-note | `VoteCount` and one test break with the move                                                                         | fixed    | Named in 1.1, the typecheck finds the import                                                                                       |
| P13 | both      | design, Touch                    | major      | On Android the page's scroll view takes the slide when the finger drifts up. `GradeTrack` is an example for iOS only | fixed    | Holds, measured. `SlideArea` around the page's scroll view, task 3.3, scope and proposal widened. This also settles P6 for Android |
| P14 | reader    | design, motion                   | apply-note | Drawing late alone does not stop the fades                                                                           | fixed    | The design names `LayoutAnimationConfig`, which appears with the bars                                                              |
| P15 | reader    | tasks 3.2                        | apply-note | No task checks that a tap beside the selected bar clears                                                             | fixed    | Added to 3.2                                                                                                                       |
| P16 | grounding | tasks 3.2                        | apply-note | Android has no swipe back in the middle of a page                                                                    | fixed    | 3.2 tells the two platforms apart                                                                                                  |
| P17 | reader    | design, Touch                    | blocker    | A root around the app would not switch off the one of the map's filter: that is the iOS file                         | fixed    | Holds. The sentence names the viewers and the welcome page, on Android                                                             |
| P18 | both      | tasks 3.3                        | apply-note | `SlideArea` would need a story of its own                                                                            | fixed    | Gone with P20                                                                                                                      |
| P19 | reader    | tasks 3.2, 3.3                   | apply-note | The drift cannot be checked before the root is there                                                                 | fixed    | Swapped                                                                                                                            |
| P20 | reader    | design, Touch                    | apply-note | The library's own root does without a component for it, on both platforms                                            | fixed    | `SlideArea` dropped. Task 3.2 checks the header on iOS                                                                             |
