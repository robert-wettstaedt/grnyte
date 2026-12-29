# Plan review

Status: clean (2026-12-29, three rounds)

## Round 1

| #   | Raised by         | Where              | Severity | Claim                                                     | Status | Reason                                                   |
| --- | ----------------- | ------------------ | -------- | --------------------------------------------------------- | ------ | -------------------------------------------------------- |
| 1   | grounding, reader | design 3           | blocker  | A place with 21 links does not use `LinkCard`             | fixed  | names `ReferencedBy`                                     |
| 2   | grounding         | design 4           | blocker  | The photo's fade stays with reduced motion                | fixed  | excepted                                                 |
| 3   | grounding         | design 6           | blocker  | Not every native list opens a page on a tap               | fixed  | "of routes"                                              |
| 4   | grounding         | design 6           | blocker  | Not every native row wraps the name                       | fixed  | names the place pages                                    |
| 5   | grounding         | proposal           | blocker  | The web draws all five lists with one component           | fixed  |                                                          |
| 6   | grounding, reader | spec, task 1.4     | major    | A route without stars is said as "Not rated yet"          | fixed  | decided so in the spec                                   |
| 7   | grounding         | tasks 1.4, 2.3     | major    | Nothing checks `null` against `undefined` for the photo   | fixed  | in the test and a story                                  |
| 8   | reader            | design 2           | blocker  | `ascentStatusByRoute` is not shared                       | stale  | shared since #1846, now in the base                      |
| 9   | reader            | spec, design 2     | major    | Loading rows are lower in large text                      | fixed  | the marks keep their room; the requirement names the row |
| 10  | reader            | design 2, 4        | major    | `loading` beside `routes` is undefined                    | fixed  | only while there are no routes                           |
| 11  | reader            | design             | major    | No table of guideline pages                               | fixed  | design 7                                                 |
| 12  | reader            | tasks 2            | major    | `profile/` gets more than 7 modules                       | fixed  | `profile/section/`, `route/row/`                         |
| 13  | reader            | task 3.4           | major    | Focus after "Show more" is checked against nothing        | fixed  | design 8                                                 |
| 14  | reader, grounding | spec, design 2     | note     | A row without a name is still a button                    | fixed  | the loading card is hidden from it                       |
| 15  | reader            | design 1           | note     | Where the icon stands                                     | fixed  | before the grade                                         |
| 16  | reader            | spec, design 1     | note     | The title's control stacks later than in `SectionHeading` | fixed  | both from 1.2                                            |
| 17  | grounding, reader | design 2, task 2.4 | note     | #1846 is merged                                           | fixed  | rebased, task dropped                                    |
| 18  | grounding         | design 4           | note     | How placeholders become rows without a fade               | fixed  | names the `key`                                          |

## Round 2

| #   | Raised by         | Where              | Severity | Claim                                                                  | Status | Reason                                                     |
| --- | ----------------- | ------------------ | -------- | ---------------------------------------------------------------------- | ------ | ---------------------------------------------------------- |
| 19  | reader            | design 2, task 1.4 | blocker  | A missing `topo` means "none" in a place's links: endless placeholders | fixed  | `photoComing` is the card's own option; test of `insideOf` |
| 20  | reader            | design 4, spec     | major    | Rows with a ground stick out of the round corners                      | fixed  | the ground is dropped, the short overlap stays             |
| 21  | reader, grounding | design 2           | major    | The button goes before the last rows come                              | fixed  | the caller reads one step ahead                            |
| 22  | reader            | spec, design 2     | major    | The button moves the page when loading ends                            | fixed  | its room is kept                                           |
| 23  | reader            | design 4, spec     | major    | Another order that brings other routes                                 | fixed  | motion and stories; the wait between is #1849              |
| 24  | reader            | design 4           | note     | The button's key after the count goes back                             | fixed  | the caller's `key`                                         |
| 25  | reader            | design 2           | note     | A route without its place yet                                          | fixed  | a line that loads                                          |
| 26  | reader            | design 2, spec     | note     | No routes and not loading                                              | fixed  | draws nothing                                              |
| 27  | reader            | design 3           | note     | Quick presses                                                          | fixed  | claim narrowed: a press draws six                          |
| 28  | reader            | task 2.2           | note     | 1.2 has no shared source                                               | fixed  | moves to `textScale.ts`                                    |
| 29  | grounding         | task 1.1           | note     | `PlaceList` is bare on iOS only                                        | stale  | dropped with 20                                            |

## Round 3

| #   | Raised by | Where       | Severity   | Claim                                               | Status     | Reason   |
| --- | --------- | ----------- | ---------- | --------------------------------------------------- | ---------- | -------- |
| 30  | grounding | design 2    | apply-note | Two texts still say to read only the ids that show  | apply-note | task 2.4 |
| 31  | reader    | design 2, 4 | apply-note | Another `key` on a new order would remove the slide | apply-note | task 2.3 |
| 32  | reader    | design 3    | apply-note | A new order can bring many rows at the same length  | apply-note | task 1.2 |

## After the review

The owner answered the first look: a page with all routes in place of a list that grows, titles that stay at the top, and a mark for routes that are not uploaded. The first makes the card
smaller: the button, its motion, the count, the read ahead (21, 24, 27, 30) and the warning by step (1, 32) are gone. The last row is a part the app has already. The other two are #1864
and #1865. No new plan round: what is left was reviewed, and the review of the code covers the rest.
