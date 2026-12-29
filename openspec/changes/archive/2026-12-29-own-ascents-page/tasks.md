# Tasks

Each test runs first and is seen red. The hooks and components have no runner: their rules are plain modules with Node tests, and the
rest is checked on devices.

## 1. Clear the ground

- [x] 1.1 Remove the first version of the list that was made for screenshots: `ascents/logbook/list/`, `ui/list/` and `DayHeading.stories.tsx`
      go, and `map/place/list/` and `stories.test.ts` are as on `develop` again. Verify with `git diff develop`.
- [x] 1.2 Read the files with their ascents in `LOGBOOK_SQL` (design 5) and remove what that replaces. Verify by test: each
      ascent holds its own files newest first and nobody else's, one without files holds none, and the states without a photo read.
- [x] 1.3 `useAscentRow` takes the route's name with each ascent. Update `AscentsScreen` and `RouteAscents`. Verify with the typecheck
      and by asking for a delete on a route's page: the question names the route.
- [x] 1.4 `ProfileHeader`: drop the side paddings and take the column's width. Verify in its stories, and on the page in landscape
      after 3.1, because a story has no cutout.

## 2. The list

- [x] 2.1 `AscentList` takes `items`, `footer` and `lead`. Verify: its stories and the ascents page look and move as before.
  - Apply note: `ascents/screen/AscentLink.tsx` draws the list too, with no rows. Check a link to an ascent: loading and not found.
  - Apply note: the footer is no cell, so `itemLayoutAnimation` leaves it out. It gets `layout={spring}`, so it moves with the rows when one opens, closes or leaves, and a new `key` for each "Show more", so it fades in at its new place and does not slide through the new days.
- [x] 2.2 `ascents/logbook/page/days.ts`. Verify by test: a heading for each day in words, `first` and `last`, one ascent on a day,
      a key that survives the upload.
  - Apply note: `ascents/logbook/` holds six modules. `days.ts` and `notice.ts` go into `ascents/logbook/page/`.
- [x] 2.3 `ascents/logbook/page/notice.ts`. Verify by test: each state's text and where its button leads, none while loading or with rows.
- [x] 2.4 Stories of `AscentList` with the profile's header and rows: a few days with "Show more", loading, nothing logged.

## 3. The page

- [x] 3.1 Put the list on the Profile tab. Remove the `fallow-ignore-file` from `useLogbook.ts`. Verify on a simulator: every way out of a
      row and back, "Show more" to the end, and on iOS a tap on the tab scrolls to the top.
  - Apply note: the list stands in a `SafeAreaProvider` of its own, as on `AscentsScreen`, or the notice stands too low on iOS. The notice gets `announce` while the page is in front.
- [x] 3.2 Update `apps/native/AGENTS.md`, its `src/profile/` and `src/ascents/` entries.
  - Apply note: `src/map/place/list/` there says that a list that can get long is a FlashList. Say when: one that starts long.
  - Apply note: the advice of Apple in design 2 stands under watchOS. The web and the sections to come carry the choice.
- [x] 3.3 i18n: no new key. Read the German and English texts of every state on the page.
- [x] 3.4 The viewer pages through the climber's whole logbook. Verify by test: the newest upload first, nobody else's, and the other
      lists in their own order.
- [x] 3.5 "Recent sessions" above the days (`profile/ProfileSection`, with a story), not above a notice.

## 4. Check

- [x] 4.1 The days equal the web profile's of the same seeded account, the order within a day included.
- [x] 4.2 Offline: an ascent logged without a connection shows at once, and its row stays open when it uploads. No placeholder
      comes back when the first sync ends.
- [x] 4.3 Release build on an Android phone with 3,000 ascents (design 8). Write the numbers into the pull request.
- [x] 4.4 The matrix of `/grnyte-verify-native`: iPhone and Android, light and dark, English and German, smallest and largest text,
      phone and tablet in portrait and landscape with a screenshot of each, the foldable in its three postures.
- [x] 4.5 Screen readers: the tree on iOS, TalkBack on Android, which has not heard `LogbookRow` yet.
- [x] 4.6 Recordings of the changes of design 6 on both platforms, with and without reduced motion.
- [x] 4.7 Prettier, eslint, the native tests, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [later] #1834 On Android, TalkBack says the state from before the tap when a row opens or closes. Older than this change.
- [later] #1839 At the largest text size on iOS, the app's group headings are larger than the section title above them.
- [later] #1619 On the foldable, a tap on the tab stops one bar short of the top (react-native-screens).
- [later] #1719 "Mehr anzeigen" is cut off at the largest text size, as the app's other inline buttons are.
