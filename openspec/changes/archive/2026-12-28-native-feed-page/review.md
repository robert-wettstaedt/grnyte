# Plan review

Status: clean (2026-12-27, convergence stop after round 3)

Round 1: 2cf10f5469f9801b0136f4b13f2d154621bda3eb
Round 2: bda4727008604a5c6d5e9daace622df819e6757a
Round 3: d0a03721280f3da1fc9f1ad6a9eda60c85eee9ce

| #P  | raised by                      | file:line      | severity   | claim                                                                                     | status     | reason                                                          |
| --- | ------------------------------ | -------------- | ---------- | ----------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------- |
| P1  | reader                         | design.md:33   | blocker    | `dayAgo` answers "today", not "Today"                                                     | fixed      | `headingOf` makes the first letter large, tested in 2.1         |
| P2  | reader                         | design.md:65   | blocker    | `acknowledge` only changes the query, so entries come after the scroll                    | fixed      | decision 7: scrolls once they are there                         |
| P3  | reader, grounding              | design.md:38   | major      | An import has one row whose `ref` is a random thing                                       | fixed      | decisions 3 and 5 leave imports out, test in 2.2                |
| P4  | reader                         | design.md:48   | major      | Connected readers are told that they need a connection                                    | fixed      | decision 9: a new text that is true either way                  |
| P5  | reader                         | design.md:59   | major      | Entries that arrive during the first sync move the list                                   | fixed      | decision 8, tried in 5.4                                        |
| P6  | reader                         | design.md:73   | major      | No mechanism for "fades only when new"                                                    | fixed      | named below the motion table; task 3.5                          |
| P7  | reader, grounding              | design.md:36   | major      | Entries without a row cannot be reacted to                                                | fixed      | decision 4 shows their first bar, test in 2.3                   |
| P8  | reader, grounding              | proposal.md:14 | major      | A person: proposal and design differ                                                      | fixed      | decision 5: `notYet(user-page)`; `onPerson` and `onRoute` named |
| P9  | reader                         | tasks.md:35    | major      | Comparison with the web only at the end                                                   | fixed      | table in the design; 5.5 stays                                  |
| P10 | grounding                      | design.md:42   | blocker    | `navigate` puts a second map over a pushed page                                           | fixed      | decision 6: `dismissTo`                                         |
| P11 | reader or grounding            |                | apply-note | Link instead of the provider (named in decision 6)                                        | fixed      |                                                                 |
| P12 | reader or grounding            |                | apply-note | Back after a place from the feed (decision 6, 5.3)                                        | fixed      |                                                                 |
| P13 | reader or grounding            |                | apply-note | The compiler holding an offer (decision 7: constant; else checked in the compiled module) | fixed      |                                                                 |
| P14 | reader or grounding            |                | apply-note | `failed` without entries (decision 9)                                                     | fixed      |                                                                 |
| P15 | reader or grounding            |                | apply-note | Indent of the heading: share the text style only                                          | fixed      |                                                                 |
| P16 | reader or grounding            |                | apply-note | Bar inset, large title, safe area (decision 1)                                            | fixed      |                                                                 |
| P17 | reader or grounding            |                | apply-note | A rejected save (decision 11)                                                             | fixed      |                                                                 |
| P18 | reader or grounding            |                | apply-note | An opened climb far outside (risks)                                                       | fixed      |                                                                 |
| P19 | reader or grounding            |                | apply-note | Terms not defined (context)                                                               | fixed      |                                                                 |
| P20 | reader or grounding            |                | apply-note | `NO_LOOK` in the tasks (3.4)                                                              | fixed      |                                                                 |
| P21 | reader or grounding            |                | apply-note | Verification steps of the tasks                                                           | fixed      |                                                                 |
| P22 | reader, grounding (reopens P2) | design.md:69   | major      | The first entry keeps its id when an event joins it, so the scroll never comes            | fixed      | decision 7: no signal needed, entries are taken in at the top   |
| P23 | reader, grounding (reopens P5) | design.md:71   | major      | The spring and the kept place work against each other                                     | fixed      | decision 7: no kept place any more                              |
| P24 | reader                         | design.md:72   | major      | `minIndexForVisible: 0` is the heading                                                    | fixed      | gone with it                                                    |
| P25 | reader                         | design.md:71   | major      | Before the mark, arrivals push old entries off the page                                   | fixed      | decision 8: the mark is set on leaving the top; tried in 5.4    |
| P26 | reader                         | design.md:69   | apply-note | The top is not 0 on iOS                                                                   | fixed      | decision 7                                                      |
| P27 | grounding                      | design.md:81   | apply-note | "The toast that other failed saves show" does not exist                                   | fixed      | decision 11 names the message                                   |
| P28 | reader                         | design.md:74   | major      | An early mark and a long sync can empty the list                                          | apply-note | decision 8, apply note at 2.4                                   |
| P29 | reader, grounding              | design.md:72   | apply-note | iOS needs `scrollToOverflowEnabled` to reach the top                                      | apply-note | 3.5                                                             |
| P30 | reader, grounding              | design.md:75   | apply-note | Late events that are older than the mark still come in                                    | apply-note | risks                                                           |
| P31 | reader                         | design.md:75   | apply-note | `away` must not wait for `answered`                                                       | apply-note | 2.4                                                             |
| P32 | reader                         | design.md:70   | apply-note | A touch ends the wait; the latest `acknowledge`                                           | apply-note | 3.5                                                             |
| P33 | grounding                      | design.md:70   | apply-note | Where `useTop` is called                                                                  | apply-note | 3.5                                                             |

Paraphrase of round 1, reader: the Feed tab's sixty placeholder rows become the real feed. `FeedScreen` reads `useFeed`, a props-only `FeedList` draws the entries under day headings. Entries about ascents use `AscentEntry`, all others a new `PlainEntry`. New events wait behind an "N new" pill, and the end of the list offers "Load older", a retry or a text. An entry about one area or block opens it on the map.

Paraphrase of round 2, reader: as before, and: until everything has synced while the page is in front there is no mark, and arriving events go straight into the list. After that, newer events are only counted until `acknowledge()` moves the mark, which changes the database question.
