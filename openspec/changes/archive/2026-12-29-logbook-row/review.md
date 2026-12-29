# Plan review

Status: clean (2026-12-29)

Round 1: snapshot 9d156ce40d8094bd90449b34cfda73507e54d56a

Round 2: snapshot f2ba5f744437283409fd4bc037e5843ac812d02a, P1 to P13 confirmed by both

Round 3: snapshot 1f83ecca71ba86f1ff6a3a853a45994db65e671b, P14 to P17 confirmed by both, clean

## Paraphrase, round 1

**What this proposes.** A new native row, `ascents/logbook/LogbookRow`, for a list of one climber's own ascents. It leads with the
route instead of the climber. Closed: type icon, route name (a link), area and block, the route's grade and stars, two lines of
the note, photos. Open: adds the climber's own opinion, the conditions and the actions it is given. The feed's "Opinion, grade,
stars, conditions" line becomes a shared `Opinion` component, and its spoken form becomes `opinionOf`. The read (#1811), the page
(#1812) and what Edit and Delete do are out of scope, so the row is only visible in Storybook after this change.

**How the existing system works.** `OpeningRow` is the row that opens in place, with slots for the arrow, note, photos and motion.
The feed's `AscentItem` fills it with feed data and reactions, and the route's ascent list fills it with a row that leads with the
climber. `NameLine` and `useNameLine` draw a name, an optional second line, and the grade above the stars. They take a whole
`FeedEntity` but read three fields of it. `TypeBadge`, `RowActions` and `row/spoken.ts` supply the icon, the buttons and the wording.

## Paraphrase, round 2

**What this proposes.** A new native row component for one climber's logbook. It leads with the route (how it went, name, area and
block, the route's grade and stars, note, photos) instead of the climber. It opens in place to show the climber's own opinion, the
conditions, the wait to upload and the actions the caller passes. The feed's opinion and conditions line becomes a shared
component. `NameLine` takes narrower data, hides its second line from screen readers and gains a `waiting` icon. The existing spec
requirements are limited to lists of several climbers. Reading the data (#1811) and the page (#1812) come later.

**How the existing system works.** `OpeningRow` owns opening, arrow, note, photos and motion, and opens for any non-empty `foot`.
`NameLine` draws a linked name with an optional place, grade and stars, and reads three fields of a `FeedEntity`. `AscentItem` draws
the opinion line inline, and `spokenAscent` in `feed/ascent/rules.ts` words it inline. The route's `AscentRow` shows a `cloud-off`
icon while an ascent waits, and the words once it is open.

## Claims, round 1

All hold but three: `opinionOf` did not exist (P1), only the row ripples on Android (P2), and the second line does not keep its
height (P3).

## Findings

| #   | raised by         | file:line           | severity   | claim                                                                                                   | status     | reason/evidence                                           |
| --- | ----------------- | ------------------- | ---------- | ------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------- |
| P1  | reader, grounding | tasks 1.1, design 2 | blocker    | `opinionOf` does not exist, the words are inline                                                        | fixed      | design 2, task 1.2                                        |
| P2  | grounding         | design 3            | blocker    | Name, photos and buttons dim, only the row ripples                                                      | fixed      | design 3                                                  |
| P3  | reader, grounding | design 3            | blocker    | "Not uploaded" in the second line wraps and the row jumps                                               | fixed      | The route list's icon in the name's line; words once open |
| P4  | reader, grounding | design 1            | major      | `detail` is read out a second time                                                                      | fixed      | design 1, task 1.4                                        |
| P5  | reader            | design              | major      | No table of guideline pages                                                                             | fixed      | design 4                                                  |
| P6  | reader            | design              | major      | No comparison with the PWA                                                                              | fixed      | design 5                                                  |
| P7  | reader            | tasks 4.2           | major      | Layouts left to the page, though the feed's parts change                                                | fixed      | task 4.2                                                  |
| P8  | reader, grounding | specs               | major      | The base spec contradicts the new row                                                                   | fixed      | MODIFIED requirements                                     |
| P9  | reader            | tasks 1.2           | apply-note | A foot that is always given opens a bare row                                                            | fixed      | design 2, task 1.3                                        |
| P10 | reader            | specs               | apply-note | A row with nothing more does not open                                                                   | fixed      | specs                                                     |
| P11 | reader            | design 2            | apply-note | Order and separator of `places`                                                                         | fixed      | design 2                                                  |
| P12 | grounding         | tasks               | apply-note | No baseline for the feed's stories, tasks without a check                                               | fixed      | tasks 1.1 to 1.4                                          |
| P13 | reader, grounding | tasks 4.1           | apply-note | `lint:unused` may report a row that only its story imports                                              | fixed      | design 6                                                  |
| P14 | reader            | specs               | major      | The limited base requirements no longer cover opening, photos and what stays reachable in a logbook row | fixed      | specs, restated in both logbook requirements              |
| P15 | reader, grounding | design 2, 3         | apply-note | An open row does get shorter after the upload; who draws the words                                      | fixed      | design 2 and 3                                            |
| P16 | reader            | design 5            | apply-note | Whether the owner chose the grade                                                                       | fixed      | design 5: open, settled before task 3.1                   |
| P17 | reader            | design 5            | apply-note | Smaller differences from the web missing                                                                | fixed      | design 5                                                  |
| P18 | reader            | design 5            | apply-note | The choice of the grade gates more than task 3.1                                                        | apply-note | Written into tasks.md, group 2                            |
