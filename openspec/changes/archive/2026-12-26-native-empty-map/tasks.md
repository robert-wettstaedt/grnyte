# Tasks

## 1. Rules and texts, no device

- [x] 1.1 Modify `explore/results/find.ts`: `stateOf` as in design section 3. Test first in `find.test.ts`.
- [x] 1.2 Modify `en.json` and `de.json` in `packages/shared/messages/`: the keys of design section 7. Verify: the message test of
      `packages/shared`.

## 2. The places

- [x] 2.1 Create `ui/notice/SearchNotice.tsx` with its story, and modify `ui/README.md`: the component, and that a notice in a sheet stands
      at the top, in a view of its own height. Verify: `stories.test.ts`.
- [x] 2.2 Modify `ResultList.tsx`, its stories and `SearchList.tsx`: the notice for `none`, the text of the answer, and the indicator
      over it. Verify: a story with `none` and `pending`, in which the notice does not move.
- [x] 2.3 Modify `SearchCover.tsx`: an empty answer is spoken only for the text in the field. Verify: the typecheck and 3.2.
- [x] 2.4 Modify `RecentList.tsx` and `SearchList.tsx`: the notice, and nothing before the recent searches are read. Verify: the
      story `None`, and that the notice does not flash before existing recent searches.
- [x] 2.5 Modify `map/sheet/SheetForm.tsx`, `SheetForm.android.tsx` and `ClimberList.tsx`: `empty`. Verify: the story `Nobody`, and in the
      real sheet the ground before and after, in both themes and at half and full height, that the notice starts below the search
      field, and that a drag on it moves the sheet.
  - Apply note: on Android the content is one point higher than its view, as in `PlacePage`, or the sheet gets no drag.
- [x] 2.6 Create `place/body/data/decided.ts`, test first, and modify `useDetails.ts` to use it with `useRead`. Verify: on a device
      without data open a link to an existing block and let the first sync end. The page never says "not found", and does not go
      blank once the block shows. Switching between two places never shows the first one's details for the second.
- [x] 2.7 Modify `PlacePage.tsx`: the notice for a place that is gone. Verify: open a place that does not exist, on Android at half
      height too, and search for something without a match: the results page shows one notice.

## 3. Checks

- [x] 3.1 First pictures on iPhone and Android for the user.
- [x] 3.2 `/grnyte-verify-native` on phone and tablet: every place of design section 2 in the sheet, the card and the panel, both
      themes, English and German, upright and sideways, with the keyboard up, largest text, VoiceOver's tree and TalkBack.
  - VoiceOver itself was not listened to. TalkBack was, for each notice, also with another tab opened before the words are read.
- [x] 3.3 Recordings of design section 6 on iPhone and Android, with reduced motion too. While typing a text without a match letter by
      letter, the notice does not blink.
- [x] 3.4 Compare with the PWA once more and bring design section 8 up to date.
- [x] 3.5 The sweep: prettier, eslint, vitest in `apps/native` and `packages/shared`, typecheck, `lint:duplication`, `lint:unused`,
      `lint:health`.

## Discovered

- [later] #1603 The map's search on Android: TalkBack and "Syncing", the count after Search, the list on a tablet
