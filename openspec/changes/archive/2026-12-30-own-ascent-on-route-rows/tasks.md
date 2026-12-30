# Tasks

Paths are under `apps/native/src/`.

Removed first: `OWN_ASCENTS_SQL` leaves `map/explore/match/matches.ts` without a re-export. Nothing else becomes needless.
Tests stand at three places: `ownTypesOf` over a real device database, `watchOnce`, and `insideOf`. They miss what is drawn, which
the stories and recordings cover.

## 1. The read

- [x] 1.1 Test first (`ascents/own/ownTypes.test.ts`, new, on `deviceDatabase`): a flash and a later attempt give a flash, someone else's
      ascent gives nothing, an unknown type counts as an attempt, and an ascent logged through `logAscent` without a server is there. Then
      `ascents/own/ownTypes.ts` (new) with the statement moved from `map/explore/match/matches.ts`. Verify: red, then green, and
      `matches.test.ts` stays green once it imports the statement from there.
- [x] 1.2 Test first (`markdown/names/watchOnce.test.ts`): a write that changes no row of the answer keeps the same `data`. Then the shared
      `changedRows()` in `watchOnce.ts`. Verify: red, then green.
- [x] 1.3 `ascents/own/useOwnTypes.ts` (new). Verify: typecheck, and the lists of 3.2 do not draw without end.

## 2. The rows

- [x] 2.1 `route/row/TypeMark.tsx` (new) in `RouteMarks`, with a story whose button changes the type. Verify: a recording shows the
      icon between two states for each change, none to a type, one type to another and a type to none, on both systems.
  - Apply note: the room between the icon and the grade belongs to the icon's own view, not to the row's `gap`, or a route
    without an ascent has a gap. Checked in the story without a type, in large text.
- [x] 2.2 Test first (`map/place/list/inside.test.ts`, whose stand-in for the types gets a flash): a flashed route of a block says "Flashed", another one does not. Then
      `insideOf` takes `types`, which `PlacePage` passes. Verify: red, then green.
- [x] 2.3 `ResultRow` takes `type` for its marks and its words, handed down by `ResultList` from `SearchList`. A story with an ascent.
      Verify: the story, and its label in the accessibility tree.
- [x] 2.4 `TopoRouteRow` takes `type`, handed down by `TopoRoutes` and `TopoViewer` from the topo's page. A story with an ascent.
      Verify: the story, and its label in the accessibility tree.
- [x] 2.5 One line on the read in `apps/native/AGENTS.md`. Verify: the entry on `src/ascents/` names `useOwnTypes`.

## 3. Verification

- [x] 3.1 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`. Verify: all pass.
- [x] 3.2 On an iPhone and an Android phone: the three lists with a flash and a later attempt, a route without an ascent, an ascent
      logged offline, edited and deleted. In light and dark, English and German, with the largest text, reduced motion, in landscape, on a tablet and on a foldable, with VoiceOver
      (its accessibility tree) and TalkBack. Verify: screenshots, and a recording of each change of the icon.
- [x] 3.3 A long block scrolled in a release build before and after. Verify: no more slow frames than before.
- [x] 3.4 The review ends on a clean round. Verify: `/review-loop` reports it.
