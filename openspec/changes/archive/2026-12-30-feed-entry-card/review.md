# Plan review

Status: clean (2026-12-30), by the convergence stop after round 2

Round 1: `fe4bcf45c3e94dd515c1399dd6a95d66d9d83058`

Round 2: `1da5039d09b0b46e0eddb0328642a1e5792ebe01`. P1, P3 to P7 and P9 to P13 confirmed.

## Paraphrases

Round 1, what this proposes: Each entry of the native feed becomes one card holding the claim strip, sentence and time, photos, rows, "Show
changes" and reactions. This replaces the box that starts below the sentence. The page behind takes the darker shade and the
card the lighter one in light and dark, with no border or shadow, and thin lines part the rows. An edit nobody reacted to
stays a small gray line on the page and grows into a card when opened. The lines between entries go, and the loading
placeholders stand in cards. It is the first part of a redesign; edge-to-edge photos, edit growth and row content are later issues.

Round 1, how the existing system works: `EditEntry` wraps every entry, draws the line between entries and clips what is moving. `FeedEntry` draws the
sentence. `RowsEntry` puts claim, rows, `MoreRow` and `ChangesRow` into one group below it, and each part draws its own corners with
`groupRow(first, last)`. A single row's photos and reactions stand outside that group. Ascent rows are `OpeningRow` on
`ToggleRow`, shared with a route's ascents and the logbook. `useGroupColors()` swaps page and group only in iOS light mode, so
Android's groups are darker than their page in light mode. Data and the reaction mutator do not change.

Round 2, what this proposes: The native feed gets one card per entry. It holds the claim strip, sentence, photos, rows, "Show changes" and
reactions. The card is drawn by a new `EntryCard` that `EditEntry` puts around every entry, so a quiet edit can grow from a gray
line on the page into a card. Rows lose their own ground, corners and margins, except for the other users of the shared
ascent row, who pass a `ground`. `RowLine` parts the rows with a new `divider` role, and `useCardColors()` makes the card the
lighter shade and the page the other.

Round 2, how the existing system works: `EditEntry` already wraps every entry, keeps the motion and the cut, and draws the line between
entries. `FeedEntry` is the sentence, and `RowsEntry` puts the claim, rows, `MoreRow` and `ChangesRow` into a group below it. Each
part of that group shapes itself through `groupRow(first, last)`, while photos and a single row's reactions stand outside
it. Route ascents and the logbook share `OpeningRow`/`ToggleRow`. `useGroupColors()` swaps page and group only in light mode on iOS.

## Claims

Round 2: every claim in the changed lines holds. Round 1: every claim about existing code and the web's card holds, but for those in P3, P5, P6 and P7.

## Findings

| #   | raised by         | file:line                     | severity   | claim                                                                                                         | status     | reason/evidence                                                          |
| --- | ----------------- | ----------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------ |
| P1  | reader, grounding | design.md:87, tasks.md:7      | major      | The contrast test for muted text cannot go green: 3.3 to 1 with its alpha, and `contrast()` ignores the alpha | fixed      | No test: it is Apple's own pair, and the design says so with the numbers |
| P2  | reader            | design.md:84, tasks.md:26     | major      | A2 is not one constant: the rows share `GROUP.padding` with every group                                       | fixed      | The plan is A1, and the design says what A2 would take                   |
| P3  | reader            | design.md:18, tasks.md:16     | major      | `EntryCard` would be the eighth module of `feed/entry/`                                                       | fixed      | It goes into `feed/card/`, which has three                               |
| P4  | reader            | tasks.md:27                   | major      | The foldable is missing, and screenshots before the choice of margins would be redone                         | fixed      | Tasks 3.1 and 3.2                                                        |
| P5  | reader, grounding | design.md:35                  | blocker    | `useGroupColors()` is not used by forms or settings                                                           | fixed      | Names its users, the day headings included                               |
| P6  | reader, grounding | design.md:47                  | blocker    | The feed's list does not recycle                                                                              | fixed      | Reworded                                                                 |
| P7  | grounding         | design.md:45                  | blocker    | Expo UI has no `GroupBox`                                                                                     | fixed      | Removed                                                                  |
| P8  | grounding         | tasks.md:11-22                | major      | The order leaves callers with props that are gone, and 1.3 needs the card of 2.1                              | fixed      | The card comes first, and all callers change in one task                 |
| P9  | reader            | design.md:24                  | apply-note | Rows would lose their cut too                                                                                 | fixed      | In the design, and a note under 2.1                                      |
| P10 | reader            | design.md:30, :56, spec.md:13 | apply-note | The line above the reactions is not defined for every entry                                                   | fixed      | Design, table and spec say when it shows                                 |
| P11 | reader            | proposal.md:19, tasks.md:20   | apply-note | Placeholders in cards have no design                                                                          | fixed      | `FeedList` wraps one `RowPlaceholders` in each card                      |
| P12 | reader            | tasks.md:9                    | apply-note | No story for a row without a ground                                                                           | fixed      | Task 1.3                                                                 |
| P13 | grounding         | design.md:86                  | apply-note | Android's rail has the page's color too                                                                       | fixed      | In the risk and in task 3.2                                              |
| P14 | reader, grounding | tasks.md:19                   | major      | `FeedScreen` and the list's story still pass `last` after 2.1 (reopens P8)                                    | apply-note | Under task 2.1                                                           |
| P15 | reader            | tasks.md:27                   | major      | No task makes A2 visible (reopens P2)                                                                         | apply-note | Under task 3.1: a switch that is never committed                         |
| P16 | reader, grounding | design.md:31                  | apply-note | A border on each bar draws a line between two bars                                                            | apply-note | Under task 2.1, tested                                                   |
| P17 | reader, grounding | design.md:38                  | apply-note | The placeholders lose their avatar                                                                            | fixed      | `lead="avatar"`                                                          |
