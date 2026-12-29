# Proposal

## Why

The profile page of the native app gets a grade pyramid (#1848): how many routes somebody climbed per grade. The app already
draws bars per grade for the votes of a route, but they are made for a handful of neighbouring grades and a few votes. With the whole
scale and hundreds of routes the numbers run into each other, and a bar is too thin for a finger (#1844).

## What Changes

- The bars of a route's votes become a chart of their own that both use, so that votes and routes keep one look.
- It takes what differs from its user: the count that fills the height, and the words a screen reader says for a count.
- Numbers above the bars that have no room are thinned out like the grades below them.
- A finger that slides sideways over the chart moves from bar to bar and chooses the one it leaves. A tap beside a bar takes the
  nearest one with a count.
- Whoever uses the chart learns every stored grade of the chosen bar, because in the V scale one bar can stand for several.
- Bars move to their new height when the counts change, and grades that come or go fade.
- The votes of a route get the same touch, motion and thinning, since they are the same chart. Their look at rest stays, except where
  numbers collided.

## Non-goals

- Counting the ascents (#1846), and the section with its title, filter and sheet on the profile page (#1848).
- The faded bars that the web app shows for a filter. No native page has them.
- Anything in `apps/web`.

## Capabilities

### New Capabilities

- `guidebook/native-grade-chart`: how the native app draws counts per grade and how a bar is chosen.

### Modified Capabilities

- `guidebook/native-grade-votes`: a tap beside a bar, a finger that slides over the bars, and numbers that are thinned out where they have no room.

## Impact

- `apps/native/src/route/chart/` (new) and `apps/native/src/route/votes/`. The route's page
  (`route/page/RouteScreen.tsx`) only gets a wrapper around its scroll view, so that on Android a slide over the votes does not scroll it.
- No entity module, table, route address or text changes. `routes_routesCount` and `routes_gradeVotes` exist in both languages.
- JavaScript only: no new native build.
- Client-breaking: nothing.
