# Tasks

Paths are under `apps/native/src/` unless they start with `packages/`, `apps/` or `openspec/`. A task that names a test
writes it first and sees it fail. New, moved and deleted files are marked in the design. "Drive" means on the iOS
simulator until section 5, which needs a new build. Section 8 lists the messages; each is added with the task that first shows it.

## 1. Find out, on the iOS simulator

- [x] 1.1 Make the header with Apple's search field leave and return with an animation. Write the way that works into the design's section 2.
- [x] 1.2 Blur the search field from code after a tap on a place: does the field keep its text, and does its X clear it?
      Write the answer into the design's section 2.
- [x] 1.3 Is MapLibre's view an adjustable element? If so, which `userInteraction` does its zoom report, and does the centre
      hold? Write the answer into the design's section 3.

## 2. The Explore tab and the row, iOS

- [x] 2.1 `rowShown.ts`. Test first: no place; a place alone; with text; with blanks only; with a filter; with the focus.
- [x] 2.2 The map screen in the Explore tab, `PlaceSheet` split off, `MapScreen` and `app/map.tsx` deleted, the bottom inset
      passed in. Drive: the tab opens on the map, nothing sits under the tab bar.
- [x] 2.3 `?place=` as a request. Drive: the same link twice, and a second link while a place is open.
- [x] 2.4 `SearchRow.tsx` replaces `SearchField`, with a short "Search" and the filter button's text while a filter is on.
      Drive: one row, live narrowing, the button's two looks and what a screen reader hears.
- [x] 2.5 The row leaves and returns by `rowShown`, and a tap on a place blurs the field. Drive every scenario of
      "The row leaves for an open place".
- [x] 2.6 The shared status pill's "Loading…" replaces `NarrowedNote` and `note.ts`; `usePillRoom` keeps it below a search row that
      the page draws itself. Drive: a first sync shows it below the row.
- [x] 2.7 Move `matches`, `useMatches`, `useFilterOptions`, `GradeRange` and `fixture` as the design's tree says. Verify: their tests pass.
- [x] 2.8 The row under reduced motion, switched on in the simulator's own Settings app: does it still slide? If so, extend the
      patch as the design's section 2 says, and try it with the build of task 4.4. Write the answer into section 2.
  - It slid. With the patch it goes at once under reduced motion and slides otherwise, seen frame by frame.

## 3. Buttons and zoom, iOS

- [x] 3.1 `RoundButton.tsx` with its story replaces `MapButton`; `expo-glass-effect` becomes a direct dependency; the zoom
      buttons go. Drive: it clears the tab bar, the credit and an open place; light and dark.
- [x] 3.2 Zoom as an action of the map, with the map's label. Drive: zooming keeps the centre; the credit and the buttons are
      still reached.

## 4. The base and the new package

- [x] 4.1 Rebase onto the branch below once it is on the current `develop`, and take over what the design's section 6 lists: the
      icons, `NO_LOOK`, `useReducedMotion`. Move `SheetPage` to `map/sheet/`. Verify: eslint
      and vitest of `apps/native`.
  - Apply note: `Action` in `FilterSheet` fails the one-component rule until task 5.8 deletes the file; the other files pass.
- [x] 4.2 Add `@expo/ui` 58.2.0. Verify: it fits `node_modules/expo/bundledNativeModules.json` (`npx expo install --check` already
      reports others that lag on purpose), then a build per platform starts and shows the map.
- [x] 4.3 Try a `FieldGroup` longer than the sheet inside a nested stack on Android: does it scroll, and does the sheet still
      drag? Write the answer into the design's risks.
- [x] 4.4 With the build that carries the patch: X clears the search, with the field focused and after a tap on a place, and
      the row then leaves. Verify that `RNScreens` was compiled from source.
- [x] 4.5 Try `GradeRange` in an `RNHostView` in a `FieldGroup` in the sheet, on both platforms: drag a handle straight, and
      slanting down and up. Does the handle keep the drag, and do the sheet and the form stay still? Write the answer, and
      the way that works, into the design's section 5. If it takes the gesture package, name it in the proposal too.

## 5. The sheets, both platforms

- [x] 5.1 `edit.ts`. Test first: "any" clears a rating and an ascent status; a switch turned off removes its key; an
      emptied list is no filter; a climber with ids in two regions is chosen and removed as one.
- [x] 5.2 The layers sheet: route folder, title bar, switches, story. Drive: a switch changes the map at once.
- [x] 5.3 The filter's route folder with its title bar and draft. Drive: Close, a swipe down, Reset, Apply.
  - Apply closes the sheet first and hands the filter over in a transition: a very large region held the sheet for a second.
- [x] 5.4 `FilterForm` with its story: pickers, switches, the two rows. Drive: each one, then Apply.
  - Apply note: `picked`, the "N selected" text, moves from `FilterSheet` into the form.
- [x] 5.5 The grade range and the count of the draft's routes inside the form. Drive: both handles by touch, also slanting
      down, and by screen reader, and the sheet does not move; the count follows each choice before Apply; with a range
      applied and the sheet opened again, the bars outside it are still there; another rating changes the number without the
      bars vanishing in between; during a first sync a tag shows no number until
      the routes are there, and a grade range alone shows one at once; a handle can be caught while it settles. A handle does not settle under reduced motion.
  - Driven at a start with rows on the device: the numbers are right while "Loading…" shows. By screen reader: see Discovered.
  - Left out: a light tick for each grade a handle passes. `feedback/haptics.ts` is not on the base.
- [x] 5.6 `TagList` with its story. Drive: choose, go back, apply; a row says that it is selected.
- [x] 5.7 `ClimberList` with its story, `ClimberSearch` for both platforms and `PillField.android.tsx`. Drive: a long list, a search with the keyboard open, on both.
- [x] 5.8 Delete what the design's section 5 names, and trim `SheetPage`. Verify: `npm run lint:unused`.
- [x] 5.9 Android: `ToggleRow` as a checkbox, and a drag handle on every sheet of the map. The credits get the system's title bar as
      well, in place of `SheetPage`: a title inside what scrolls takes no drag down. Drive on the phone: tap a row, Apply,
      drag the sheet by its handle, dark mode.

## 6. Android

- [x] 6.1 `SearchRow.android.tsx` on `PillField`. Drive: the scenarios of tasks 2.4 and 2.5.
- [x] 6.2 `RoundButton.android.tsx`. Drive: it and the credit clear the floating tab bar and an open place.
- [x] 6.3 Zoom as an action with TalkBack. Drive: both actions, then the credit and the buttons.
  - So far: TalkBack meets the map once, as an adjustable control, then the credit and the buttons. Its zoom cannot be driven over adb: see Discovered.

## 7. Documents

- [x] 7.1 `apps/native/AGENTS.md`: what it says about `useToTop`, `SheetPage`, the temporary map screen and the disabled `Switch`. Verify: each name it gives still exists.
- [x] 7.2 `openspec/changes/add-native-app/`: the status pill no longer offers the map's search or filter dismiss (decision 16
      and `specs/interface/native-look/spec.md`), and Android's filter is the router's sheet (decision 16's table).
      Verify: `openspec validate add-native-app`.

## 8. Messages

- [x] 8.1 In both `en.json` and `de.json`, sorted: the short "Search", the filter button while a filter is on, the map's
      label. Reuse `map_filtersOn`, `map_zoomIn` and `map_zoomOut`. Verify: the messages test of `packages/shared`.
  - Apply note: the filter button's label is `common_filter`, with `map_filtersOn` added while one is on. No new key for it.

## 9. Verification

- [x] 9.1 `/grnyte-verify-native` on both platforms: light and dark, portrait and landscape, large text, VoiceOver and
      TalkBack, errors and warnings, and an Android Release build, for the new native module.
  - Not covered here: VoiceOver by ear, zoom through TalkBack and the Release build. All three are under Discovered.
- [x] 9.2 The repo's hand-back checks over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`,
      `lint:duplication`, `lint:health`. The web app is not driven at 375x667 and 1280x800: only messages are added.

## Discovered

- [later] #1497: drop the patch of `react-native-screens` once a release contains its pull request 5128.
- [later] #1479: the map's zoom and the grade handles with VoiceOver and TalkBack, by hand. No tool here can trigger them.
- [x] #1272, #1290 and #1462 say in a comment what they build on: the row's rule, the place request, the button group.
- [later] #1459: the search bar, the filter sheet and the layers button in an Android Release build.
