# Tasks

Native paths are under `apps/native/src/`.

## 1. Move page for several

- [x] 1.1 Modify `move/rules.ts` (`Moving.ids`, `name` optional) with `rules.test.ts` first: two areas rule out both and what lies inside either; verify red, then green
- [x] 1.2 Modify `move/device/moving.ts` so that a key with several numbers reads the rows that are there in the key's order, with `move/device/moving.test.ts` (create) first over a device database: all there, one gone, none there, one awaiting the server, a key whose order runs against the numbers; verify red, then green
  - Apply note: `Moving` also carries each row's uuid (`moving.ts` selects `id` already), and `useMove` reads again by uuid, so a row whose number changed with its upload while the page was open still moves. Add that case to the test.
- [x] 1.3 Modify `move/device/save.ts` with `save.test.ts` first: three blocks keep the order they are given and one Undo brings all back, three routes send the fingerprint of all their lines; modify `ui/refusals/refusedPlace.test.ts` to the new shape; verify red, then green
- [x] 1.4 Modify `move/useMove.ts` and `move/MoveScreen.tsx`: the title and the question for several; add a case with commas to `start/links.test.ts`; verify the type check and, on a simulator, the page opened with three ids

## 2. Selecting

- [x] 2.0 Take the owner's pick of the look, or option A if there is none by now; verify `design.md` ("Look") names which
  - Apply note: option A without a pick only while the owner is away (root `AGENTS.md`, "Look first"); the question was posted with a sketch.
- [x] 2.1 Try where the button stands: draw `move/Destination.tsx` over the list in `map/place/body/PlacePage.tsx` behind a constant, on an iPhone simulator and the Android phone at every height of the sheet, and beside the bar that steps through siblings; verify `design.md` ("Options checked", 8) names the way that held, with a screenshot of each height
  - Apply note: `move/Destination.tsx` is modified here, not used as it is: its caller gives the ground (none on glass, as `PlacePage` does with `OnGlass`), the insets (none at the bottom where the surface floats, none at the sides in the panel and the card) and a key that stays while only the number changes, so that "Move 1 to…" to "Move 2 to…" does not cross-fade. Add a story on glass; the text must stay readable over rows there.
  - Apply note: the second way of "Options checked" 8 as first written (the button leaves with the sheet) does not hold the spec and is not taken; the sheet does rise when selecting starts, and the button stays at every height (review, round 3). If the button cannot follow the sheet's position, it is placed by the height the sheet rests at (`rest`, `aim` of the provider). If neither holds the spec on the phone, stop and ask.
- [x] 2.2 Try the mark as the systems' own in a list of 100 rows (a story), on an iPhone simulator and the Android phone; verify `design.md` ("Options checked", 1) names what was seen and which mark is taken
- [x] 2.3 Create `select/selection.ts` with `selection.test.ts` first (`toggled`, `pickedOf`, `gone`, rows not read yet); verify red, then green
  - Apply note: rows are `[]` once the place is read and holds none (`insideOf` answers `undefined` then), so that `gone` ends selecting when every row moved. Ending clears the ids in the provider, in an effect, so that Undo brings the rows back unticked. Test: all rows moved, then back.
- [x] 2.4 Create `select/SelectMark.tsx` and `select/SelectMark.android.tsx` with stories (ticked, not ticked); verify `src/stories.test.ts` passes and both stories on both systems
- [x] 2.5 Create `select/SelectToggle.tsx` with stories ("Select", "Done", large text); verify both on an iPhone simulator
  - Apply note: the count and "Select" go into one view at the heading's end; `SectionHeading` spreads its children with `space-between`.
- [x] 2.6 Modify `map/place/places.tsx` to hold the selection of one visit and drop it with the visit in front; create `select/useSelection.ts`; verify the type check
- [x] 2.7 Modify `ui/kind/LinkRow.tsx`, `ui/kind/CardRow.tsx` and `route/row/routeLink.tsx` for `selected` and `onLongPress`, with stories for a row that can be ticked and one that is; verify the stories of rows without `selected` look as before, side by side
- [x] 2.8 Modify `map/place/list/inside.tsx`, its test first: while selecting a row ticks instead of opening, and only who may edit gets a long press; verify red, then green
- [x] 2.9 Modify `map/place/list/PlaceList.tsx` and `map/place/body/PlacePage.tsx`: the word at the heading's end for who may edit, `Destination` with the text or the button, the way to the move page with `openForm`; verify on an iPhone simulator that a cancelled move page comes back with the same rows ticked
  - Apply note: `moves_selectFirst` (2.12) comes first.
  - Apply note: also verify on both systems that tapping another marker while selecting, and coming back, leaves neither place selecting (spec, "Another place"), and that Undo after all rows moved brings them back unticked.
- [x] 2.10 Modify `map/place/PlaceStack.android.tsx` so that back ends selecting first, and `PlacePage`'s escape the same; verify on the phone: back while selecting, and back after a cancelled move page
- [x] 2.11 Remove `select-move` from `ui/gaps.ts`; verify the type check
- [x] 2.13 "Select all" (added by the owner with the look): `allOrNone` and `isAll` in `select/selection.ts`, test first; the word before "Done" in `PlacePage`; `moves_selectAll` and `moves_selectNone` in both message files; verify red, then green, and on both systems
- [x] 2.12 i18n: add `moves_selectFirst` to `en.json` and `de.json` for the text while nothing is ticked; use `moves_select`, `common_done`, `moves_moveSelected`, `moves_titleMany` as they are; verify both files are sorted and hold the same keys

## 3. Look

- [x] 3.1 Post the first look for iPhone and Android with every state in a picture and each difference from the PWA as a question; verify the answers, or that the default was taken while the owner is away, stand in `design.md`
- [x] 3.2 Check the motion table of `design.md` in recordings on an iPhone simulator and the phone, with reduced motion too; verify each line of the table

## 4. Hand-over

- [x] 4.1 Modify `apps/native/AGENTS.md` ("Layout": `src/select/`, and `src/move/` for several); keep `.agents/skills/ux-research/findings/2009-select-in-a-list.md`; verify with prettier
  - Apply note: the merge form is merged; the line on it in `design.md` ("Risks") is stale.
- [x] 4.2 Verify on devices by `/grnyte-verify-native`: three blocks ticked and moved to another area on an iPhone and the Android phone, online and without a connection, Undo brings all three back; areas and routes too; the four layouts, light and dark, English and German, large text, VoiceOver and TalkBack
- [x] 4.3 Run the sweep over the touched paths: prettier, eslint, vitest of native and shared, the type check, `lint:unused`, `lint:duplication`, `lint:health`; drive the PWA at 375x667 and 1280x800 only if a shared file changed; verify every command exits 0

## Discovered

- [ ] [later] #2115 A refused move of several places names only the first (older, in the shared queue code)
