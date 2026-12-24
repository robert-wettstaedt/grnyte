# Tasks

Paths are under `apps/native/src/` unless they start with `packages/` or `apps/`. A task that names a test writes it first
and sees it fail. Groups 1 and 2a do not need the place branch. Group 2b starts after task 2.0.

## 1. Rules, no device, without the place branch

- [x] 1.1 Move `score.ts` and its test to `packages/shared/src/map/explore/`; the web's search page imports it. Verify: the test
      passes there, and the web's typecheck.
- [x] 1.2 `map/explore/results/find.ts`. Test first against the device database: name and description of each kind, "ü" in both
      cases, `%` and `_` as plain characters, an unnamed route, a block without a name, the order,
      a sector told from an area, the second line with one and with several regions.
  - Apply note: the route filter alone is the reason for own reads; `useMatches` does not wait for the map by itself.
- [x] 1.3 Measure those reads on the very large test region and write the number into the design's risks.
  - Apply note: the phone's number put routes at two letters and the sort on one shared collator (design, Risks).
- [x] 1.4 `recent_searches` in `packages/shared/src/powersync/localTables.ts` and `results/recents.ts`. Test first: newest first,
      one per text whatever its case, at most 8, remove one, clear, blanks are not kept.
  - Apply note: the web's `ui/navigation/search/searchHistory.ts` has the same rules over an array. Share it only if the
    table's version is not shorter; sharing needs a wider `x-paths`.
- [x] 1.5 The camera rule beside `markers/layout/selection.ts`, a pure function: which matches are drawn, whether one is in the
      free part of the map, the centre and the extent. Test first: matches in one place, on two continents, the only match
      under the sheet, the best match hidden by the filter, none drawn.
  - Apply note: one framed point goes through `pointFocus` (`packages/shared/src/map/focus.ts`), which keeps a closer view.
- [x] 1.6 `results/useResults.ts`, with its rule as a pure function: the last answer stays until the next is there, an answer
      to an older text never replaces a newer one, and "No results" needs the streams `map` and `guidebook` synced. Test first:
      a late answer, an empty answer before and after the sync.
  - Apply note: `match/useMatches.ts` has a private `useLater` and the `ready` and `synced` pattern. Reuse them.

## 2a. Rows and messages, without the place branch

- [x] 2.1 Messages in `en.json` and `de.json`: `search_resultCount` (one and other), the spoken rating, and the words for
      "N more". Verify: the message test of `packages/shared`, and both locales hold each key.
  - Apply note: `filter_firstAscensionistsMore` already reads "{count} more. Refine your search". Reuse the text as the
    climbers' list does rather than add `search_more`, unless the key's prefix forbids it.
- [x] 2.2 `ResultRow`, `ResultList` and `RecentList` with stories: long names, large text, no results, loading, offline, each
      kind, a route with and without a rating. `ResultList` has no scroll view of its own. A route row calls
      `notYet('route-page')`, a new name under #1333 in `ui/gaps.ts`. Test first: the toast, and that nothing opens. Verify:
      the stories test and the look of each story.
  - Apply note: until 2.0 the kind's icon and word come from a local stand-in with `kindOf`'s shape; 2.0 replaces it.
  - Apply note: the climbers' list stops at 30 rows, this one at 50.
- [x] 2.3 A first screenshot of the rows from an iPhone and an Android phone for the user, before the rest.

## 2b. The surface, on the place branch

- [x] 2.0 Rebase onto `develop` once #1272 is merged. Read `map/place/` again and correct design sections 2, 4 and 7. Then
      one more round of `/review-loop plan` over design sections 1, 2 and 7: round 3's fixes are unchecked. The rows
      take `kindOf` from `map/sheet/kind.ts`. Verify: typecheck and the tests of groups 1 and 2a.
- [x] 2.4 `map/place/history.ts`: `showResults`, `endSearch`, `close`. Test first: a place over the results closes to
      them and asks for no move, the results close to nothing, a cleared text leaves the open place, results drop the places
      before them, and only a submitted search sets `move.request`.
  - Apply note: `PlacePanel` keys its stack by the first visit's id, so taking the results out from under an open place
    remounts it. Keep the place's scroll position, or key by something that survives.
  - Apply note: `places.tsx` sets the sheet to half height only when nothing was open. `showResults` must do so too, also
    after a place at full height or lowered to its header.
- [x] 2.5 In `add-native-app`, `navigation/map-sheet`: "Close returns to the bare map" gets the case with results, and decision
      14 says so. Verify: `openspec validate add-native-app --strict`.
- [x] 2.6 `surface.ts` and `places.tsx`: `typing`. Test first: on a phone the place's sheet leaves while typing and the tab
      bar's room is taken; typing leaves the history alone in every window, so an open place shows again after leaving; a marker tapped
      while typing gives the results and then the place; the focus over shown results, then back, ends the search; the Search key without
      text ends it too.
  - Apply note: `search/rowShown.ts` must keep the search row while `typing`, in every window, also once the focus is lost
    by a drag.
- [x] 2.7 iOS simulator: does the system's search keep its text when the sheet comes right from the Search key? Use a bare
      list. Write the answer into the design's risks.
- [x] 2.8 `SearchCover`: on a phone the list under the field, the tab bar's room, above the card when held sideways, the map
      hidden from screen readers behind it; in a panel window in the panel's frame above the place panel, which is hidden
      from screen readers instead. Its `BackHandler` listens in every window. Verify: its story, and VoiceOver and TalkBack cannot reach the map.
  - Apply note: it needs a story or an entry in `NO_LOOK`, or `src/stories.test.ts` fails.
- [x] 2.9 The field: the Search key on both platforms, the X beside iOS's field, Android's arrow and system back, and
      `clear()` on `SearchRowRef`. Verify: each row of the table in design section 1, on the simulator, the phone and a tablet window.
- [x] 2.10 `PlacePage` draws the results for the key `results` in its own header and `ScrollView`; the field is emptied when
      the results leave. Verify on Android: scroll and drag the sheet after list, place, list; then the card and the panel.
- [x] 2.11 The number of results is spoken once the text rests. Verify with VoiceOver and TalkBack.
  - Apply note: accepted by the owner on the announcement, the voice was not heard. Android: the app sends one announcement with the count ("2 Ergebnisse") a
    second after the last letter, read from the system's accessibility events. iOS: tree checked (VoiceOver does not run
    in the simulator).
- [x] 2.12 `MarkerMap` takes the claim `search:<request>` with the rule of 1.5. Verify: the scenarios of the
      `map/camera-ownership` delta on the simulator.
  - Apply note: the claim is of the kind `entity`, so `packages/shared/src/map/camera.ts` stays as it is.
  - Apply note: decide once per request and keep the answer: later changes of the drawn places (an edited text, a filter,
    a sync) must not frame again.
  - Apply note: whether a match is in view is known only with the markers. `MarkerMap` has to remember a move by hand since
    the submit, and then claim nothing.

## 3. Compare

- [x] 3.1 Compare the search bar with Google Maps on a phone.
  - Apply note: done by the owner on their own phone: the bar there drops its shadow over the results, as built here. A
    search in their Maps app would have shown their own history, so nothing else was compared.

## 4. Verification

- [x] 4.1 `/grnyte-verify-native`: every scenario of `map/search-results`, light and dark, English and German, both orientations,
      tablet, large text, VoiceOver and TalkBack.
  - Apply note: the voice of the spoken count was not heard (2.11). The rest was driven, dark mode and German on Android included.
- [x] 4.2 Drive an open place, then a search, then a turned phone in each step of the table in design section 1.
- [x] 4.3 The web's search page at 375x667 and 1280x800: the order of its results is as before the move of `score.ts`.
- [x] 4.4 The repo's hand-back checks over the touched paths, for the app, the shared package and the web's search page.

## Discovered

- [later] #1315: people in the list, once another person's page exists in the app.
- [later] #1333: a route row opens the route's page, and `route-page` leaves `ui/gaps.ts`.
- [later] #1525: Android's field loses its text when the app's language changes while a search is typed.

## 5. Findings from the owner's look

- [x] 5.1 Large window: the typing list shows below the search field, as high as its rows.
- [x] 5.2 Android: no filter button in the field while a search is typed.
- [x] 5.3 Ripple on Android and a pressed look on iOS for result rows, recent rows, remove and clear.
- [x] 5.4 No line under the last row. The rows fade out under the search field on a phone.
- [x] 5.5 A progress indicator for an answer that takes longer than 300 ms. Skeleton rows stay with their own issue.
- [x] 5.6 Without recent searches the list says what can be searched.
- [x] 5.7 Android: the screen flickers on back from the results.
  - Apply note: the view around the map took accessibility props only while a search was typed, so it came and went as a
    native view, the map left the window with it and loaded again. It is kept now (`collapsable={false}`). No build
    kind changes that, so a Release build did it too.
- [x] 5.8 See 5.2 to 5.6 on the Android phone.
- [x] 5.9 iPad: a tap on a recent search runs it. The field there leaves its search when anything beside it is touched,
      so the tap that picks a recent search is not taken for that.
- [x] 5.10 iPhone: the list passes below the search field, which is glass. Android keeps the fade: its field is solid.
- [x] 5.11 iPad: the typing list is on the right and the results on the left. The owner decides where they go.
  - Apply note: kept. The system places its search field at the right end of the bar, and a field on the left would be
    one of our own.
