# Tasks

Paths are under `apps/native/src/` unless they start with `packages/` or `apps/`. "Create" and "modify" say whether the
file exists today.

## 1. The symbol

- [x] 1.1 Modify `packages/shared/src/theme/icons.ts`: `map-pin-x` gets its SF and Material symbol. Run
      `npm run icons -w @grnyte/native`. Verify: `icons/generate.test.ts` fails before the run and passes after it.

## 2. The view

- [x] 2.1 Create `ui/notice/props.ts`, `ui/notice/ContentNotice.tsx` and `ui/notice/ContentNotice.android.tsx`, with the fade
      of design section 4. Verify: the typecheck. The fade is checked in 3.3.
- [x] 2.2 Create `ui/notice/ContentNotice.stories.tsx`: empty, under a filter with a button, not found, offline, failed with
      a button, search, without a title, long texts, and one that appears on a press. Verify: `stories.test.ts`, and both
      story bundles from Metro (`npm run storybook`) hold `ContentNotice`.
- [x] 2.3 Modify `ui/README.md` and `apps/native/AGENTS.md`: when to use it, what room the page has to give it, and who
      speaks on iOS. Verify: read against design section 3.

## 3. Checks

- [x] 3.1 First pictures on iPhone (light and dark) and Android (light), for the user. On iOS also the story with long texts
      at the largest text and the one without a title: they decide the first two risks of the design.
- [x] 3.2 `/grnyte-verify-native` over the stories on iPhone and iPad: both themes, English and German, upright and sideways,
      smallest and largest text, a drag that starts on the text and on the button, the accessibility tree.
- [x] 3.3 The same on an Android phone, with TalkBack, and with the text size changed across 1.5 while the story with long
      texts is open.
- [x] 3.4 Recordings of the notice appearing on iPhone, with reduced motion too.
- [x] 3.5 The same recordings on Android.
- [x] 3.6 The sweep: prettier, eslint, vitest in `apps/native` and `packages/shared`, typecheck, `lint:duplication`,
      `lint:unused`, `lint:health`.
