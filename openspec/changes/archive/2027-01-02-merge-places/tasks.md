# Tasks

Native paths are under `apps/native/src/`. Every file in a folder `merge/` is created, the route files included, every other
one modified.

## 1. Data

- [x] 1.1 Copy: `merges_reasonMixed` and `merges_keepTitle` in `en.json` and `de.json`; verify the message tests
- [x] 1.2 `merge/data/side.ts`: one area, block or route as a `MergeSide`, by number or uuid; verify with Node tests over a device database for a row made offline, a block without a name, a route without a grade, a rating of 0, a refused value that waits for the server's copy, and a source that comes back late or never
- [x] 1.3 `merge/pick/routes.ts` and `useRegionRoutes.ts`: the region's routes with sector and crumbs; verify with Node tests for a route made offline and one of another region
- [x] 1.4 `merge/pick/candidates.ts`: nearby ones, the search, never the source, and both reasons; verify with Node tests per kind, per reason and for an area whose only child is the source
- [x] 1.5 `merge/data/preview.ts`: counts and the fingerprint of the counted lines; verify with a Node test that the fingerprint is that of the counted lines, also when one is redrawn during or after the read, and that after a refusal it waits for the source and never counts the merged state
  - Apply note (P21): after a refusal wait with `caughtUp` (`sync/write/caughtUp.ts`), then check that the source is there: blocks sync before their routes and topos. Test a block that is back before its routes.
  - Apply note (P24): a source that is still missing after a whole checkpoint is gone: `EditNotice`, no endless retry.
- [x] 1.6 `merge/data/save.ts` through `saveQueued`; verify with Node tests per kind that the source leaves, the survivor has the chosen values, and the queued args carry `was` and, for a route, `topoLines`
- [x] 1.7 `replaced` in `map/place/history.ts` and `places.tsx`; verify with Node tests for the open visit, an earlier one, two in a row and none
- [x] 1.8 `merge/data/land.ts`; verify with Node tests that run the router's own reducer: the page in front, an earlier one, another tab's, the ascents page, none

## 2. Parts

- [x] 2.1 `selectable` takes a choice of one (`forms/fields/tags/`); verify in Storybook that Android draws a radio button and the tags still draw checkboxes
- [x] 2.2 `BothMap` takes both names from its caller, its callers and `saidOf` included; verify `both.test.ts` and that its stories look as before
- [x] 2.3 `merge/parts/ValueSection.tsx` with stories: name, grade, long text, year, rating, location; verify on both systems
  - Apply note: `RatingStars` (`forms/fields/tapped/rating/`) draws stars in an Expo UI row, `LocationPicture` hosts `BothMap` in a form.
- [x] 2.4 `merge/parts/CountRows.tsx` with stories: counting, counted, removed lines; verify on both systems that no row moves when the counts arrive

## 3. Pages

- [x] 3.1 `MergeContext.ts`, `MergeSteps.tsx`, `PickStep.tsx` and the layouts and first pages in `app/(modals)/<areas|blocks|routes>/[id]/merge/`; verify on a simulator loading, filled, empty, failed, denied and gone
- [x] 3.2 `KeepStep.tsx` and its routes; verify on a simulator each kind, and that back keeps the choices
- [x] 3.3 `ConfirmStep.tsx` and its routes, with the save; verify on a simulator counting, counted, failed, working and refused, and that a second press after a refusal is sent with a fresh fingerprint
- [x] 3.4 `surface.ts`, `turn.ts`, `app/+native-intent.ts` and their tests, `start/links.test.ts` and `stories.test.ts` know the form; verify each new test is seen red once
- [x] 3.5 Landing for a route, a block and an area; verify on a simulator that back skips the source, also when the form was left while it waited, and on the phone that the search of a large region answers each key without a visible wait
- [x] 3.6 First look: every state on iPhone and Android to the owner, before the code review
  - Apply note (P25): the first look shows a long name in Android's bar and asks whether the cut title is fine. #1995's move screen has the same title.
- [x] 3.7 Open the form from `usePlaceMenu.ts` and `RouteActions.tsx`, remove `merge` from `ui/gaps.ts`; verify the type check finds no call left

## 4. Hand-over

- [x] 4.1 Name `merge/` in `apps/native/AGENTS.md`, note the first native build on the three mutators in `apps/web`, add the research to `findings/2002-merging.md`; verify with prettier
- [x] 4.2 Against a throwaway stack: merge two routes with one field chosen by hand, online and offline; merge with the survivor renamed meanwhile, with the form open and after it closed; verify both sides in the database
- [x] 4.3 `/grnyte-verify-native`: four layouts, light and dark, English and German, largest text, VoiceOver and TalkBack, a recording of each state change with and without reduced motion
- [x] 4.4 Run prettier, eslint, the native and shared tests, type check, `lint:unused`, `lint:duplication` and `lint:health` over the touched paths; verify every command exits 0
- [x] 4.5 The notice's Open (#1995) shows the source's page; verify by a refused merge on a device
