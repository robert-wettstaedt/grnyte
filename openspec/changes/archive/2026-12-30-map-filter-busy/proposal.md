# Proposal

## Why

Applying a filter to the map takes seconds on an Android phone, and nothing says so (#1882). The filter button stays as it was, and a filter sheet opened meanwhile shows the filter from before and keeps showing it, so a second "Apply" would undo the first.

The cause: "Apply" and "Reset" set the filter in a transition. Everything that reads it, the sheet's draft and the filter button included, sees the old one until the map has been rendered with the new one.

## What Changes

- "Apply" and "Reset" set the filter at once. Only the map follows later, by its own deferred copy of the filter. The sheet and the filter button therefore always show the last choice.
- The map screen's pill says "Loading…" from the press until the markers of the new filter are on the map. It comes without the pill's usual delay of 250 ms: the work that follows can hold up the timer, so a delayed pill would come after the wait.
- The same pill shows while a sent search, or places that changed, are still being drawn. There it keeps its delay, so a fast answer shows nothing. It does not show while the result list covers the map.

## Capabilities

### Modified Capabilities

- `map/native-controls`: what the reader sees between "Apply" and the new map.

## Non-goals

- A faster map: #1898 and #1665.
- The web app.
- A new sign or new texts: the pill, its spinner and its word are there already.

## Similar cases checked

- `GradeSection` shows its range through `useOptimistic`, and `useGroup` sets the chosen group outside its transition: neither shows an old value.
- A layer's switch is set without a transition, so the layers sheet opens with it. It hides or shows a layer of the map and loads nothing.
- The result list has its own state while it searches.

## Options checked

- React: `useDeferredValue` in the map's screen in place of `startTransition` in the sheet. `useOptimistic` was not taken: it needs the transition to last until the markers are drawn, and part of that is in reads and frames after it.
- The pill: `usePillOffer` as it is, with one new mark for an offer that shows without delay.
- Guidelines: both systems ask for an indicator as soon as a wait starts ([Apple, Loading](https://developer.apple.com/design/human-interface-guidelines/loading), [Material, Progress indicators](https://m3.material.io/components/progress-indicators/guidelines)). Effort small, no deviation.

## State changes the reader sees

| Change                               | How it moves                                                                       |
| ------------------------------------ | ---------------------------------------------------------------------------------- |
| The pill comes and goes              | It slides in from the top and back out, as everywhere. At once with reduced motion |
| The filter button is filled or empty | The system's own change, now with the press instead of with the map                |
| The markers                          | They fade as before                                                                |

## Impact

`apps/native` only. No table, route, mutator or remote function changes, so nothing breaks for an open tab or an older build.
