# Tasks

## 1. The words and the link list, test first

- [x] 1.1 Modify `map/place/body/data/facts.ts` and `facts.test.ts`: a parking spot has no fact line, and `coordinates` is
      exported for the row, its two cases tested directly. Check: seen red.
- [x] 1.2 Modify `APP_LINK_PREFIXES` in `apps/web/src/lib/auth/app/contract/constants.ts` and the literal list in
      `association.server.test.ts`: `/parking`. Check: the test seen red before the constant changes.

## 2. The row

- [x] 2.1 Modify `apps/native/package.json`: `expo-clipboard`, in the version Expo's SDK names. Check: `npx expo install --check`
      has nothing to say about it.
- [x] 2.2 Modify both catalogues: `parking_coordinatesCopied`. Check: the key at its sorted place in both, and the typecheck once
      2.4 uses it.
- [x] 2.3 Create `map/place/body/coordinates/CoordinatesRow.tsx` with stories at rest, copied, and in the southern and western
      hemisphere. Check: the stories on iPhone; on Android the row at rest and copied in the page itself (3.4).
- [x] 2.4 Modify `feedback/haptics.ts` (`copied`). Create `handoff/useCopy.ts` and `map/place/body/coordinates/PlaceCoordinates.tsx`. Modify
      `PlacePage` and `PlaceBody` to draw it for a parking spot below the actions, with a story of the whole body, the line on
      `src/handoff/` in `apps/native/AGENTS.md`, and `stories.test.ts`, which lists the parts without a look of their own. Check: 3.3.

## 3. Check it

- [x] 3.1 Modify `add-native-app`: the header of a parking spot in decisions 14 and 33, the proposal,
      `guidebook/native-screens` and `navigation/map-sheet`; tick task
      10.10, its link part moved to #1309, deleting to #1557 and the Maestro flow to #1558.
- [x] 3.2 Native builds with the new module: iOS, Android debug, and an Android Release build that is started and copies once,
      since only that one is shrunk. A missing keep rule goes into `extraProguardRules`. The Release build
      refuses the local stack, so it is installed over a debug build that has synced a parking spot.
- [x] 3.3 `/grnyte-verify-native` on simulators: a parking spot opened from the map, with its area open, and by the app's own link, on a phone
      and a tablet, in portrait and landscape, both themes, English and German, smallest and largest text, the accessibility
      tree, offline, a second tap while the check mark shows, the copied text read back from the clipboard; the motion
      recorded, with reduced motion too.
      Without the server it was checked on the Android phone.
- [x] 3.4 The same page on the Android phone after the review, in both themes, with TalkBack.
- [x] 3.5 Prettier, eslint, vitest in `apps/native` and of the link file's test, the typecheck, `lint:unused`,
      `lint:duplication` and `lint:health` over the touched paths.
