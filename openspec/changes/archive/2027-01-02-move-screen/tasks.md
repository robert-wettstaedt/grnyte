# Tasks

Native paths are under `apps/native/src/`.

## 1. Shared

- [x] 1.1 Move the web's `sync/powersync/queue/undo.ts` with its test to `packages/shared/src/entities/device/undo.ts` and point `db.svelte.ts` at it; verify the moved test passes and no file names the old path
- [x] 1.2 Create `packages/shared/src/entities/device/moveBack.ts` (`areasBack`, `blocksBack`, `routesBack`) with a test written first: several old parents, a block's slot, the empty fingerprint of a route, `undoes` and `was` on each; modify the web's `moves.ts` to use it; verify red, then green, and the web tests of `moves.ts` pass unchanged

## 2. The page

- [x] 2.1 Create `move/rules.ts` with `rules.test.ts`: the first level, each reason, each hint and destination per kind; verify green
- [x] 2.2 See the tests of 2.1 red once by mutation; verify one production edit per rule group fails a test
- [x] 2.3 Create `move/device/moving.ts`, `move/device/useBlockRoutes.ts`, `move/MoveScreen.tsx`, `move/Destination.tsx` and the three routes; add `moves_reasonSector`; verify every state shows on an iPhone simulator
- [x] 2.4 Create `move/device/save.ts` with its test first over a device database: each kind stored and shown, the fingerprint of the counted lines, Undo before and after the upload, a refused move, lines gone, an old parent that is gone; verify red, then green
- [x] 2.5 Modify `MoveScreen.tsx`, and create `move/useDestinations.ts`, `move/useMove.ts` and `move/offerUndo.ts`: save, the question about lines, `busy`, the failure to store; remove the link parameters that are there for pictures only; verify on a simulator
- [x] 2.6 Create `move/Destination.stories.tsx`, one story per state; verify `src/stories.test.ts` passes
- [x] 2.7 Settle the look by the owner's answers in `design.md`, "Answers of the owner"; verify the section names each answer, or that the default was taken while the owner is away

## 3. Ways in and out

- [x] 3.1 Modify `map/place/surface.ts`, `map/place/turn.ts`, `usePlaceMenu.ts`, `RouteActions.tsx` and `ui/gaps.ts` so that Move opens the page; verify the type check
- [x] 3.2 Cover the move page in the tests of `surface.ts`, `turn.ts` and `start/links.test.ts`; verify each is seen red once
- [x] 3.3 Create `ui/refusals/refusedPlace.ts` and use it in `refusals.tsx`, its test first from moves and a merge that were queued and refused; verify red, then green, and on a simulator that "Open" on a really refused move leads to the area from the Profile tab and from a route's page in Explore
- [x] 3.4 Delete `temp/picker/`, `app/(tabs)/profile/picker.tsx` and its button; verify no file outside `openspec/` names them

- [x] 3.5 Modify `sync/start.ts` to empty `undo_pins` at the start, its test in `start.test.ts` first; verify red, then green
- [x] 3.7 Modify `move/Destination.tsx` so that the bottom stands above the keyboard, with `useKeyboardOverlap` taken out of `forms/fields/page/TextPage.tsx` into `forms/useKeyboard.ts`; verify in recordings on an iPhone simulator and the phone, with reduced motion too, that a phone on its side still shows the list, and that the page with one long text looks as before
- [x] 3.8 Modify `move/Destination.tsx`, `move/MoveScreen.tsx` and `picker/PlacePicker.tsx` so that the bottom floats over the list; verify on an iPhone simulator and the phone: first and last row, text and button, with and without the keyboard, dark
- [x] 3.6 Modify `picker/PlacePicker.tsx` so that a drag closes the keyboard over an empty level and a search without a match too; verify on an iPhone simulator, and in a recording on the phone that the bottom comes down when the keyboard closes

## 4. Hand-over

- [x] 4.1 Modify `apps/native/AGENTS.md` ("Layout"), `apps/native/.claude/rules/forms.md` (the one page whose button is at the bottom), the three mutators' notes on the first native build, and `.agents/skills/ux-research/findings.md`; verify with prettier
- [x] 4.2 Verify on devices by `/grnyte-verify-native`: each kind online and offline, Undo, refused, Android's back, the four layouts, dark, German, large text, the labels for VoiceOver, TalkBack, recordings with and without reduced motion
- [x] 4.3 Comment on issues 2002 and 2009 what they can reuse; verify by the links in the pull request
- [x] 4.4 Run the sweep over the touched paths: prettier, eslint, vitest of shared, native and the touched web tests, the three type checks, `lint:unused`, `lint:duplication`, `lint:health`; verify every command exits 0

## Discovered

- [later] #2093 The shared `undoSnapshot` keeps quiet when no answer comes, and undoes a refused move whose notice is gone.
- [later] #2094 The picker has a page's colors in a dark sheet, and its path line hides after a change of text size.
- [later] #2097 On a phone on its side the keyboard covers half of the search field, on every page that has one.
- [later] #1915 TalkBack reads the label of every Android form button twice.
- [later] #1931 A toast with an action breaks words at the largest text size.
