# Design

Paths are under `apps/native/src/route/`.

## Context

- `votes/GradeVotes.tsx` is the card with the votes of a route. It holds which bar is selected, builds the bars with `columnsOf`
  (`votes/columns.ts`) and draws them with `VoteBars` and `VoteBar`. `VoteCount` in the heading shows all votes or those of the selected bar.
- `columnsOf` answers one column per grade of the reader's scale, from the lowest to the highest that has a count, and at least five.
  Its `id` is the first stored grade of the column. In the V scale a column can stand for two (V3 is 6A and 6A+).
- `badged` spaces the grades below the bars evenly when not all fit, counted from the tallest bar.
- Reads and writes: none. No schema change.

## System and library options

| Option                                        | Why not                                                                                                                              |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `Chart` of `@expo/ui` 58.2 (Swift Charts)     | iPhone only. No tap or selection in its properties or in `ios/ChartView.swift`, and it animates only when the number of bars changes |
| Jetpack Compose, `@expo/ui/jetpack-compose`   | Has no chart                                                                                                                         |
| Material 3                                    | Lists no chart among its components                                                                                                  |
| A chart library                               | A new dependency for bars the app already draws                                                                                      |
| The bars of the votes, made reusable (chosen) | Already on both platforms, with badges, screen reader labels and large text                                                          |

## Guidelines

| Page                                                                                                | What the chart takes from it                                                                                                                                                                   | Where it differs                                                                                                     |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [Apple: Charts](https://developer.apple.com/design/human-interface-guidelines/charts)               | Bars start at zero, and the largest value fills the height where values vary widely. Where marks are too small for a finger, the whole plot area becomes the target and people slide across it | A very small count is drawn 10 % high so that it can be seen (`barHeight`, shared with the web app). It exists today |
| [Apple: Charting data](https://developer.apple.com/design/human-interface-guidelines/charting-data) | Charts of one kind look alike                                                                                                                                                                  | Nowhere                                                                                                              |
| [Material: components](https://m3.material.io/components)                                           | Lists no chart, so Android gets the same one                                                                                                                                                   | Nowhere                                                                                                              |
| [Material: touch targets](https://m3.material.io/foundations/designing/structure)                   | 48 dp for a target                                                                                                                                                                             | With the whole scale a bar is about 10 dp wide. The slide makes up for it: the target is the chart                   |

## Differences from the web app

`GradeHistogram.svelte` is the counterpart.

| Web app                                                    | Native                           | Status                                            |
| ---------------------------------------------------------- | -------------------------------- | ------------------------------------------------- |
| A thin bar has to be hit                                   | Nearest bar, and slide to choose | Decided with the owner                            |
| All numbers show, and three digits run into each other     | Thinned out                      | Decided with the owner                            |
| Chips below four grades                                    | Bars, at least five places       | Decided with the owner                            |
| One bar per stored grade, so V3 stands there twice         | One bar per name                 | Decided with the owner                            |
| A tap on an empty grade clears the selection               | It means the nearest bar         | Decided with the owner                            |
| Grey text below the bars, always at the first and the last | Badges, always at the tallest    | On purpose, as in the votes                       |
| Lowest bar 8 % high                                        | 10 %                             | On purpose, as in the votes and the map's filter  |
| A line with the number of ungraded routes, where asked for | None                             | Not needed: the web's profile does not ask for it |
| Bars faded by a filter                                     | None                             | Not in scope                                      |

## Decisions

### One chart in `chart/`

`votes/columns.ts`, `VoteBars.tsx` and `VoteBar.tsx` move to `chart/` as `columns.ts`, `GradeBars.tsx` and `GradeBar.tsx`. `GradeVotes`
uses them. `GradeBars` takes:

| Prop       | Meaning                                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `columns`  | From `columnsOf`. Each column gets `grades`, all stored grades it counts                                                       |
| `full`     | The least count that fills the height. The votes pass 4, so that one vote stays a low bar. Without it the tallest bar fills it |
| `words`    | What a screen reader says for a count                                                                                          |
| `selected` | The `id` of the selected column, held by the parent, because #1848 clears it when its sheet closes                             |
| `onSelect` | Gets the chosen column, or nothing when the selection is cleared                                                               |
| `loading`  | A `Placeholder` as high as the chart in place of the bars, so that nothing below moves when they come                          |

The votes keep their own, lower placeholder: a change there is a change of the route's page. `loading` is for #1848, where the sessions below the
chart must not move, and #1844 asks for its story.

### Touch: nearest bar, and slide to choose

- Each column stays a `Pressable`, so keyboards and screen readers work as today. An empty column answers a tap too and takes the nearest
  column with a count (`nearest` in `chart/nearest.ts`; of two equally near ones, the higher count). It stays hidden from screen readers.
- A tap on the selected bar clears the selection. An empty place stands for its nearest bar in this too: a tap there clears the selection when that bar is selected.
- A pan gesture (`usePanGesture`) lies over the chart. It starts after 8 points sideways and gives up after 8 points up or down, so the
  page still scrolls. While it runs, the bar under the finger is shown as selected. The finger can leave the chart upwards and stays with the
  nearest column at the ends. Lifting it chooses that bar. A slide never clears: it ends on a bar.
- `GradeBars` brings its own `GestureHandlerRootView`, since the pages above it have none and a `GestureDetector` needs one. On iOS that is
  enough, as in `GradeTrack.tsx` of the map's filter.
- On Android a scrolling page needs one around its `ScrollView` too. Without it the page takes the touch as soon as the finger drifts up: the
  slide ended without a choice and the page scrolled away. With it the same slide chose its bar and the page stayed, and a tap and a drag up
  worked as before (both measured on a phone). The outer one switches the inner one off, so the two do not compete.
- So `route/page/RouteScreen.tsx` gets a `GestureHandlerRootView` around the `ScrollView` with the votes, on both platforms: on iOS it is a plain
  view. #1848 does the same on the profile page. A root around the whole app would do it for every page at once, but on Android it would also
  switch off those of the viewers and the welcome page, which is a change of its own.
- On iOS 26 and later a swipe to the right anywhere on a page goes back. On the chart the slide wins. Beside it and from the screen's edge the page still goes back. Nothing has to be set for that: measured on a page pushed onto a native stack (iOS 27.3), slides to the right of 0.12, 0.3 and 0.6 s each chose a bar, a swipe below the chart went back, and a drag up scrolled.
- A gesture that the system interrupts goes back to the bar that was selected before.
- The parent hears `onSelect` once, when the finger lifts. A sheet therefore does not open while the finger moves.

A tap alone, without the slide, would be less code, but at about 10 points per bar it often takes the neighbour.

### Numbers and grades share one rule

`marksOf` in `chart/marks.ts` says which columns have their grade below them. The tallest bar comes first, then the lowest and the highest grade with a count, each only where it has room beside the ones before. Others stand evenly between them, as far apart as the widest grade of the chart needs, which keeps the row calm. Only the tallest, the ends and the selected one go by their own width and can stand closer. (Decided with the owner in the pull request, before that the grades were spaced evenly from the tallest bar alone.)

When the widest number has no room between two bars, only those columns have a number too. The selected column always has both. The others stay where they are, or grades would come and go all over the chart under a finger that slides. Only the ones that the selected grade or number would touch give theirs up meanwhile. With large text the widths are measured with the text scale, and a long grade at the end of the chart moves inward so that it stays in the card.

A number wider than its bar can still run into a taller bar beside it. Such a number is left out. The selected one stays and lies in front of the neighbours, which are dimmed then. Numbers take no taps, because they reach over the neighbours.

### State changes a person can see

| Change                                              | Motion                                                                                                                                                                                                         | Reduced motion |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| A bar is selected, or another one while sliding     | It stands at full strength at once, the others dim to 40 %, 0.2 s                                                                                                                                              | At once        |
| The selection is cleared                            | The others return, 0.2 s                                                                                                                                                                                       | At once        |
| A number or grade comes or goes                     | Fades, 0.15 s. While a finger slides, at once: they would lag behind it                                                                                                                                        | At once        |
| A count changes                                     | The bar grows or shrinks to its height, its number rides on it: spring of 0.4 s, no bounce                                                                                                                     | At once        |
| The number itself changes                           | At once. The bar below it already shows the change                                                                                                                                                             | At once        |
| Grades are added or fall away at an end             | They fade, 0.15 s, and the others slide and change their width with the same spring                                                                                                                            | At once        |
| The chart turns, or its window changes size         | The same spring, together with the bars' width                                                                                                                                                                 | At once        |
| The chart appears, or takes the placeholder's place | It stands there at once, in the same height. Bars, numbers and grades are drawn once the width is known, inside a `LayoutAnimationConfig` with `skipEntering` that appears with them, so none of them fades in | At once        |

`useLayoutMotion` (`ui/motion/`) brings the spring and the fades. No vibration: the app's other sliders have none.

## Risks

- A sideways gesture in a list that scrolls: checked in a story inside a scroll view on both platforms.
- 25 columns with a layout transition each: the late frames are measured on the Android phone when #1848 puts the chart on its page. Here the
  recording must show no visible stutter.
