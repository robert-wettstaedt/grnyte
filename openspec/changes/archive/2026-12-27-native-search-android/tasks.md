# Tasks

## 1. The count

- [x] 1.1 Move `explore/open.ts`, its test and `explore/useOpenPlace.ts` to `explore/open/`, unchanged, and modify the imports in
      `app/(tabs)/explore/index.tsx` and `markers/places/usePlaces.ts`. Verify: the typecheck and `open.test.ts`.
  - Apply note: their own relative imports change with the folder.
- [x] 1.2 Create `explore/spoken/spoken.test.ts` and `explore/spoken/spoken.ts`, test first: `spokenOf` with every row of the table in
      design section 4. Verify: `npx vitest run src/map/explore` in `apps/native`, each test seen red once.
- [x] 1.3 Create `ui/a11y/useSaid.ts` out of `ui/notice/useSpoken.ts`, and modify that one to use it. Verify: a notice is read once with
      TalkBack, as in 3.2.
  - Apply note: a notice that is switched off passes `''` and not `undefined`, or it is read again when its page comes back.
- [x] 1.4 Create `explore/spoken/useSpokenAnswer.ts`, call it in `app/(tabs)/explore/index.tsx`, and modify `results/SearchCover.tsx`: it no
      longer speaks. Modify the comment in `results/SearchList.tsx` that names it. Verify: the typecheck, and 3.2.

## 2. The list on a tablet

- [x] 2.1 Modify `place/surface.ts`: `FIELD`, and `explore/search/SlideAway.android.tsx` to use it. Verify: the field has the same place as before
      on a phone and at tablet width.
- [x] 2.2 Modify `results/SearchCover.tsx`: the view that places the list in a window with a side panel. Verify: 3.1.

## 3. Checks

- [x] 3.1 On the Android phone, at tablet width upright and sideways and at its own size: the list below the field with the same edges,
      with a long list and the keyboard up, dark, German and the largest text. A tap on the map right beside the list reaches the map.
- [x] 3.2 With TalkBack: every scenario of "The list speaks for itself", a search without a match, the same text typed again within a second, and the way to another tab and back. Each
      is spoken as often as design section 4 says.
- [x] 3.3 On an iPhone and an iPad simulator: the list where it was, a search with Search pressed at once, and no warning in the log.
- [x] 3.4 The sweep: prettier, eslint, vitest in `apps/native`, typecheck, `lint:duplication`, `lint:unused`, `lint:health`.
