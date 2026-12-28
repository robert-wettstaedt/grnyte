# Tasks

Native paths are under `apps/native/src/`.

## 1. The way to the map

- [x] 1.1 Try the navigation on an iPhone with a throwaway page: full-screen page over the form, layers over it, opened and closed quickly, a place's
      sheet open below. Verify: every page closes and the place is back at its height, by what the
      screen shows after each step; the recording follows in 6.4. If not, ask the maintainer.
- [x] 1.2 Modify `map/place/surface.ts` and `map/location/read/LocationProvider.tsx`: which paths read the position, which turn the compass, and that `/blocks/<id>/location`
      counts as a form's. `surface.test.ts` first and seen red, layers and credits of both maps included; `mapInView` stays as it is.
- [x] 1.3 Create `map/layers/LayersPage.tsx`, `map/layers/credits/CreditsPage.tsx` and `map/sheet/useMapSheet.ts` from the bodies of `app/map-layers`, `app/map-credits` and the options
      in `start/AppStack.tsx`; modify those three and `SheetPage` (`onClose`), and list both pages in `stories.test.ts`. Verify: Explore's three sheets open and close as before.

## 2. The value

- [x] 2.1 Modify `forms/edit/edited.ts`: `Spot`, `spotAt`, `pin` and its comparison, a new `edited.test.ts` first and seen red: moved, marked, removed, set, unchanged,
      not known, an area without one.
- [x] 2.2 Modify `blocks/form/device/editedBlock.ts`, test first and seen red: with a location, a rough one, none, one whose row is missing, one set
      offline and not uploaded, each by number and by uuid.
- [x] 2.3 Modify `blocks/form/device/saveBlock.ts`, test first and seen red: set, moved, marked, removed, each with `was.pin` and the device's row; the existing test
      that a new name leaves the location stays green, and one that a location not known is not sent.
- [x] 2.4 Modify `forms/edit/EditSteps.tsx` and `EditContext.ts`: `valuesOf`, `children` and the replaced values. Verify: the area's tests pass unchanged, typecheck.

## 3. The form's section

- [x] 3.1 Modify `feed/place/map/BlockMap.tsx`: the marker cross-fades when it changes. Verify: its stories, and the feed opens without a fade.
- [x] 3.2 Create `blocks/form/location/section/LocationField.tsx` and `LocationRow(.android).tsx` with stories: none, locating, set, rough, a conflict.
- [x] 3.3 Create `blocks/form/location/section/spot.ts` (`spotOf`), test first and seen red: exact, approximate, taken long ago but just arrived, an approximate one of some
      minutes, none. Then `useCurrentSpot.ts` around it. Verify in the app with 3.6.
- [x] 3.4 Modify `forms/FormBody.tsx`, `FormScreen.tsx` and `actions/bar.ts`: a value whose change animates the rows on iOS. Verify: a recording of a row coming and going, and with reduced motion.
- [x] 3.5 Modify `EditFields.tsx` and `EditScreen.tsx`: `location` and `confirmSave`. Verify: the area's stories as before, "Save" with "Choose on map" saves nothing.
- [x] 3.6 Modify `BlockScreen.tsx`: fills both. Verify in the app: each row, the question on a removed location and on no other save.
- [x] 3.7 Texts: every key exists in both languages. Verify: no new key in `packages/shared/messages/`.

## 4. The map page

- [x] 4.1 Create `blocks/form/location/start.ts`, test first and seen red: the form's spot, the sector, an area above it whose blocks lie two levels down, all blocks, only parking, nothing at all.
- [x] 4.2 Modify `map/markers/places/usePlaces.ts`: its parameter's type, and the located blocks in its answer. Verify: Explore as before, typecheck.
- [x] 4.3 Create `blocks/form/location/LocationMap.tsx` and `LocationStep.tsx`, and list them in `stories.test.ts`. Verify in the app with 4.4: the start, Done moved and not moved, Done without a location on each
      system, leaving asks.
- [x] 4.4 Create the routes `location`, `layers` and `credits` below `app/(modals)/blocks/[id]/edit/` and modify `BlockSteps.tsx`. Verify: a case for each in `start/routes.test.ts` (the redirect
      covers them already, so seen red by breaking it), and layers opened while the map follows the position.

## 5. "Move on the map"

- [x] 5.1 Create `forms/row/useEditable.ts` and `forms/row/EditNotice.tsx` from `EditSteps.tsx` and `EditScreen.tsx`, and list the notice in `stories.test.ts`. Verify: both forms still say that a row is
      missing or may not be edited.
- [x] 5.2 Create `blocks/form/BlockMove.tsx`, listed in `stories.test.ts`, and the routes in `app/blocks/[id]/location/`; modify `start/AppStack.tsx`, `start/routes.ts`, `app/+native-intent.ts`, `start/links.test.ts` and
      `start/routes.test.ts`, both tests seen red. Verify in the app: moved, not moved, left with a spot picked, a conflict and Done again, only the mark changed by someone else, the block
      deleted meanwhile, no right.
- [x] 5.3 Modify `map/place/body/PlaceMenu.tsx`, `map/place/turn.ts` (`FormPath`, its test first) and `ui/gaps.ts`. Verify: the place's sheet leaves and comes back at its height.

## 6. Check the page

- [x] 6.1 A first look on iPhone and Android, shown to the maintainer before the review.
- [x] 6.2 On a throwaway stack: set, moved, marked and removed offline, each shows at once and reaches the server; a new name leaves the location; another
      member's move brings the choice, and both versions can be saved; access denied, only an approximate location also on the press that asks for access, and none; "Save" while the form looks for a position.
- [x] 6.3 Both systems: phone and tablet, portrait and landscape with a screenshot of each, dark, German, smallest and largest text, VoiceOver's tree and
      TalkBack. Android: phone only. The iPad: drag the map over the form.
- [x] 6.4 A recording of the section, both map pages, the layers and the save on both systems, with reduced motion too, against the list in the design.
- [x] 6.5 Measure `usePlaces` on Android with a large region: the time from the press to the map.
- [x] 6.6 Modify `apps/native/AGENTS.md`: `src/blocks/form/location/`, and that a form brings its own layers and credits pages. Modify the Purpose of
      `openspec/specs/guidebook/native-block-form/spec.md`: it says the form leaves the location alone.
- [x] 6.7 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems.
