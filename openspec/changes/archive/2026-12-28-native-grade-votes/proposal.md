# Native grade votes

## Why

The route page (#1333) shows how the climbers of a route graded it, as the web app's does under "Grade opinions". The app has no chart
for it. This is the second of six pull requests for that page.

## What Changes

- A component `GradeVotes` in `apps/native/src/route/votes/`: the heading "Grade opinions" with the number of votes, the original grade and
  a bar for every grade from the lowest to the highest that got a vote. A grade in between without votes keeps its empty place.
- A bar has the grade's colour, its votes above and its grade badge below. Where not every badge fits, evenly spaced
  ones stay, counted from the grade with the most votes.
- A tap on a bar selects it: the others fade, and the heading shows its badge and its votes. A second tap clears it. An empty place takes no tap.
- There are always bars, and always at least five places: with few votes the grades beside them stand there empty, so that a single vote
  has something to compare with. Up to four votes, a bar is as high as its share of four, so one vote stays a low bar.
- Grades that read the same in the reader's scale share one bar.

It counts with the shared `scaleRungs`, `rungSpans`, `rungCounts` and `barHeight`, which the map's grade filter uses, and draws grades with
`GradePill`, whose height now stops growing with its text on Android.

Checked before building by hand: `@expo/ui` has a `Chart` on iOS only. It cannot select a bar and puts no number above one. A chart package
(`react-native-gifted-charts`) was compared and turned down by the user for a chart this small.

## What moves

| Change                          | Motion                                                                                                                                                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A bar is selected or cleared    | The other bars fade to 40 % and back, 200 ms, from where they are                                                                                                                                                   |
| Pressed                         | None of its own: the fade starts with the tap                                                                                                                                                                       |
| The heading shows another count | The badge and the number roll in, up when the number grows and down when it falls, or towards the higher grade between equal numbers, 200 ms, and the old ones fade in 150 ms, as the count in the sibling bar does |
| A vote is added while it shows  | None: it happens behind the form that logs the ascent                                                                                                                                                               |

With reduced motion the bars and the heading change at once.

## Differences from the web

- Grades below the bars, in the heading and without bars are the grade badge, as everywhere in the app. The web writes them as small text.
- On the V scale the web draws one bar per stored grade, so two bars can both read V3. Here they are one.
- With fewer than four different grades the web shows small labels in place of bars. Here the bars always show, as the user chose: most
  routes have few votes, so the chart would rarely be seen.

## Capabilities

### New Capabilities

- `guidebook/native-grade-votes`: how the app shows the grades that climbers gave a route.

### Modified Capabilities

None.

## Non-goals

- Reading the votes from the device, and what shows while they load, offline or without any vote: the page's own pull requests.
- The charts of an area or a sector, with routes in place of votes and a filter.
- The web's double bars on the V scale.

## Impact

`apps/native/src/route/votes/`, `apps/native/src/ui/pill/GradePill.tsx` and one line of `apps/native/AGENTS.md`. No table, mutator, URL or message is new: `routes_gradeOpinions`,
`routes_gradeVotes` and `routes_originalGrade` exist.
