# Name the ascents part of the native route page after ascents

## Why

`CONTEXT.md` separates the ascent from the climber. The part of the native route page that shows the newest ascents and
the grade votes is named after the climbers, although it lists no people (#1725).

## What Changes

- `route/page/climbers/RouteClimbers.tsx` becomes `route/page/ascents/RouteAscents.tsx`; its folder moves with it.
- `route/data/climbersLoading.ts` becomes `route/data/ascentsLoading.ts`, with its test.
- `RouteLists.tsx` and `stories.test.ts` follow.

Nothing visible changes. No URL, remote function or table changes, so nothing is client-breaking.

## Non-goals

- `ClimberList`, `ClimberSearch` and `map-filter/climbers.tsx`: they list people.
- `climber` and `climbers` in `routePage.ts`: the first ascensionists.
- `packages/shared` and `apps/web`.
