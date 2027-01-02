# Tasks

## 1. The shared state of a form that adds something

- [x] 1.1 Let `finish` of `useLeaveGuard` take a function that leaves in place of a path, and give `useQueuedSave` the optional `leave` (design D2), asked only while the form is open; the type check passes and the edit forms behave as before on a device
- [x] 1.2 Create `forms/add/newForm.ts` with the pure parts (the values a form opens with, whether something was typed) and `newForm.test.ts`, seen red once
- [x] 1.3 Create `forms/add/useNewForm.ts` over it (values, uuid, `useQueuedSave`, `saveAgain`, `useReopened`) and move `AscentSteps` onto it; the ascent form's tests pass and logging an ascent still works on a device

## 2. Reading and saving a new area

- [x] 2.1 Create `areas/form/add/device/regionChoice.ts` (addable regions, the preselected one, whether the menu or the line shows) with `regionChoice.test.ts`, which covers a link that names a region outside the list; seen red once
- [x] 2.2 Create `areas/form/add/device/newArea.ts` with `readRefusedArea` (the refused write named by `restore` as values, uuid and reason) and `createArea` (name and region checked, `areas.create` queued with the parent's `rowRef`), with `newArea.test.ts` against the test database of the other `device/` tests, seen red once
- [x] 2.3 Let `reopen` of `areaCreateQueue` answer the form under a parent only while that parent is on the device, with a case in the entry's existing test `apps/web/src/lib/sync/powersync/queue/ops/queue.creates.server.test.ts` (run with `--project server`), seen red once, and note the app as a caller of `areas.create` in the entry's comment

## 3. The form

- [x] 3.1 Let `NameField` of `forms/edit/EditFields.tsx` pass `autoFocus`, and create `NewAreaFields.tsx` with `NewAreaFields.stories.tsx`: under an area, at the top with the menu, with a refused name; the stories show on iPhone and Android
- [x] 3.2 Create `NewAreaContext.ts`, `NewAreaSteps.tsx`, `NewAreaScreen.tsx` and `NewAreaDescription.tsx` as in design D3, with the waiting, missing, sector, no-permission and no-region states; each state is seen on a device
- [x] 3.3 Add the routes `app/(modals)/areas/add/` and `app/(modals)/areas/[id]/add/` (`_layout`, `index`, `description`); `npx expo export --platform ios` resolves them and a link to the description's page opens the first page
- [x] 3.4 i18n: use the existing keys (`areas_newArea`, `areas_inArea`, `areas_namePlaceholder`, `areas_nameHint`, `regions_title`, `areas_regionRequired`, `common_add`, `areas_notAnAreaTitle`, `areas_notAnAreaBody`, `areas_noAddableRegion`); any key that turns out to be missing goes into both `en.json` and `de.json`; the form is read in English and German on a device
- [x] 3.5 First look: post a screenshot of the form on iPhone and Android in the thread, with the Look options and the table of differences from the PWA, each "on purpose" row as a question; the message is posted before the review of the code starts

## 4. After the save

- [x] 4.1 Make `idOf`, `kindOf` (`map/place/body/data/details.ts`) and `entityOf` (`map/explore/open/open.ts`) split a key at its first dash, with a test on `area--5` in `details.test.ts` and the test of `open.ts`, seen red once
- [x] 4.2 Let a visit in `map/place/history.ts` carry a `uuid`, let `add` take a visit with the same uuid as the same place, and add `rekey` and the rule that picks what to rekey, with tests in `history.test.ts`, seen red once
  - Apply note: a rekey changes the key that claims the camera (`MarkerMap` claims with key and request), so `rekey` drops a `move` that has no `view`, with a test; else following the reader's location stops when the upload is answered.
- [x] 4.3 Let `open` and `useShowOnMap` in `places.tsx` take the uuid, and let `createArea`'s caller leave through it (design D4); on both systems the new area is the open place after a save from over the map, with back leading to the parent, and after a save from a form opened over another tab
- [x] 4.4 Let `PlacesProvider` look up the uuid of a visit with a negative number, watch the numbers of the visits' uuids and call `rekey` (design D5); on a device the new area stays open through its upload: right after the save, when the upload is answered under a form, below another place, and when the area was opened from its parent's list
- [x] 4.5 Key `PlaceBody` by the visit's `id` and let `useDetails` keep the last details across a rekey of the same visit; a recording of the upload shows the title and the list without a blink
  - Apply note: the read by the old number can answer empty before the rekey. Keep the last details while the visit's uuid still has a row, so "Area not found" neither shows nor is announced; check with VoiceOver and TalkBack, a recording can miss the announcement.

## 5. Refusals, gaps and paths

- [x] 5.1 `openHref` opens the form of a refused `areas.create`, joins `restore` with `&` onto an address with a query, and answers nothing for the field `parentFk` and for `form_noPermission`; `openHref.test.ts` covers the form under a parent, the form at the top of a region and both exceptions, seen red once
- [x] 5.2 Remove `add-area` from `ui/gaps.ts` and widen `FormPath` in `map/place/turn.ts` by `/${string}/add`; the type check and `notYet.test.ts` pass
- [x] 5.3 Add the research to `.agents/skills/ux-research/findings.md` ("A form that adds something"); `npx prettier --check` passes on it and every claim has its link

## 6. Verification

- [x] 6.1 Prettier, eslint, the native and shared vitest for the touched tests, the web server test of the create entries, `npm run check -w @grnyte/native`, `lint:unused`, `lint:duplication` and `lint:health` pass over the touched paths
- [x] 6.2 `/grnyte-verify-native` against a throwaway local stack on an iPhone simulator and the Android phone: add an area under a parent online; add one offline and see it sent when the connection returns; add one at the top of a region; a refused name shows at its field and the form keeps what was typed; a refusal after the form closed opens the form again from its notice, under a parent and at the top of a region
- [x] 6.3 All four layouts (phone and tablet, portrait and landscape) with a screenshot of each, light and dark, English and German, large text; VoiceOver and TalkBack reach and name every control; a recording of the save and the landing on iPhone and Android, with reduced motion too
- [x] 6.4 Comment on issue 2020 that the form is there, and on issues 1997 and 1998 with what they can reuse and that `reopen` of their create entries still offers "Open" when the parent has left the device; create two follow-up issues with `npm run issues:followup -- 1996 "<title>"`: the picker in a form refused for its parent, and every use of the device number on the page of a place made on the device (the edit form from its menu, Share); each issue number stands in the pull request (issues 2051 and 2052)

## Workflow follow-up

- Archive the change before the pull request is marked ready.
