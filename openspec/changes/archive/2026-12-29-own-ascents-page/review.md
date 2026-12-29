# Plan review

Status: clean (2026-12-29, round 2: its one major sits on a fix of round 1 and became an apply note)

| Round | Snapshot                                 | Reviewers         |
| ----- | ---------------------------------------- | ----------------- |
| 1     | d7231f4e625ed0922e2e98b35053723c393e6927 | reader, grounding |
| 2     | 280aaa87b2e5e4be84471f17065f85883e612161 | reader, grounding |

After round 1 the plan changed its approach: six days with "Show more" in the list the ascents page has, in place of every ascent
in a FlashList. Most findings fell with the text they were about.

## Paraphrases

Round 1, what this proposes: the Profile tab gets every own ascent below the numbers, by day, as one FlashList with the header in it.
Rows are the existing `LogbookRow`. The place sheets' cell moves to `ui/list/`, the photo read folds into the ascent read,
`useAscentRow` takes a name per ascent, `ProfileHeader` the column's width.

Round 1, how the system works: the row, the read and the delete exist, but no page shows the list. All reads are live and local.
The place sheets have a FlashList with cells keyed by item. Ascents and photos are two reads, so a deleted ascent's photos can leave first.

Round 2, what this proposes: the own ascents by day in one list, six days first and six more for each "Show more". The list is the ascents page's
`AscentList` with ready-made items, a footer and a placeholder lead. Two small modules build the day lines and the notice.

Round 2, how the system works: as in round 1. `AscentList` is an `Animated.FlatList` with header, headings, states and motion.

## Findings

| #   | Raised by         | Where          | Severity   | Claim                                                                    | Status     | Reason                                                   |
| --- | ----------------- | -------------- | ---------- | ------------------------------------------------------------------------ | ---------- | -------------------------------------------------------- |
| P1  | reader, grounding | design 4       | blocker    | The tab bar does not shrink here, and Android's tab tap does not scroll  | fixed      | Claim removed, the iOS tap is checked in 3.1             |
| P2  | reader, grounding | design 6       | blocker    | One card behind all rows is iOS only, and FlashList does not order cells | fixed      | Fell with FlashList                                      |
| P3  | grounding         | design 2       | blocker    | FlatList does not keep every row                                         | fixed      | Table rewritten                                          |
| P4  | reader            | own-profile    | major      | "Come or go" contradicts the slide after a delete                        | fixed      | Requirement rewritten                                    |
| P5  | reader            | own-profile    | major      | Rows can move when the first sync ends                                   | fixed      | The spec now forbids only placeholders in between        |
| P6  | reader            | design 5       | major      | The viewer takes seconds with thousands of files                         | fixed      | It gets the files of the days that show                  |
| P7  | reader            | task 1.1       | apply-note | `arrivals` is quadratic                                                  | fixed      | Fell with FlashList                                      |
| P8  | reader            | design 6       | apply-note | `closeUp` would run on recycled cells                                    | fixed      | Fell with FlashList                                      |
| P9  | reader            | design 4       | apply-note | `ProfileHeader` needs the insets for its room                            | fixed      | Said in design 4                                         |
| P10 | reader            | design 6       | apply-note | `ContentNotice` fades by itself                                          | fixed      | Table corrected                                          |
| P11 | reader, grounding | design 9       | apply-note | The viewer's order differs from the web and is not listed                | fixed      | Newest upload first is kept, the smaller range is listed |
| P12 | reader            | design 5       | apply-note | There is no constant `arrived`                                           | fixed      | Reworded                                                 |
| P13 | reader            | design 8       | apply-note | "Late" has no number, the recipe no source                               | fixed      | Compared with the ascents page, tool named               |
| P14 | grounding         | task 1.1       | apply-note | The move needs a generic context and a story entry                       | fixed      | Fell with FlashList                                      |
| P15 | grounding         | task 1.4       | apply-note | A story cannot show the cutout                                           | fixed      | Said in 1.4                                              |
| P16 | grounding         | tasks 2.3, 3.1 | apply-note | No verification of their own                                             | fixed      | 3.1 has one, 2.4 is stories                              |
| P17 | reader            | design 6       | major      | "Show more" jumps while rows move with the spring                        | apply-note | Task 2.1                                                 |
| P18 | reader, grounding | tasks 2.2, 2.3 | apply-note | `ascents/logbook/` would hold eight modules                              | apply-note | Task 2.2                                                 |
| P19 | reader, grounding | task 2.1       | apply-note | `AscentLink` draws the list too                                          | apply-note | Task 2.1                                                 |
| P20 | reader, grounding | task 3.1       | apply-note | The page needs its own `SafeAreaProvider`, and `announce`                | apply-note | Task 3.1                                                 |
| P21 | grounding         | design 2       | apply-note | Apple's advice is for watchOS                                            | apply-note | Task 3.2                                                 |
| P22 | reader            | task 3.2       | apply-note | `AGENTS.md` says long lists are FlashLists                               | apply-note | Task 3.2                                                 |
