# Tasks

Paths are under `apps/native/`. "Plan" is `openspec/changes/add-native-app`.

## 1. Avatars

- [x] 1.1 `scripts/profile-avatars.mjs` draws an avatar for every ASCII letter and digit into `assets/avatar/`
      and writes `src/shell/avatars.ts`, which maps the character to its image.

## 2. Tabs

- [x] 2.1 Remove first: the stand-in note in `src/app/(tabs)/_layout.tsx`, and `useOwnName` from the Android
      layout into `src/shell/ownName.ts`.
- [x] 2.2 `src/app/(tabs)/_layout.tsx`: the Profile trigger takes the avatar of the synced name's first character, and the
      bar never minimizes (plan, decision 12).

## 3. Checks

- [x] 3.1 iPhone simulator: a pushed page keeps the bar, each tab keeps its stack across switches, content
      scrolls clear of the bar and the bar stays while it scrolls.
  - Apply note: seen on iOS 27.3 in a debug build. An iPad shows the app in an iPhone-sized window until #1266
    sets `ios.supportsTablet`, so the iPad layout is #1266's to check.
- [x] 3.2 Profile icon with a synced name, selected and unselected.
  - Apply note: seen on iOS 26.3 with the avatar. The person icon before the name has synced has no test and
    was not seen on screen: the lookup returns nothing for a missing name, so the trigger keeps its symbol.
- [x] 3.3 The verification matrix of `/grnyte-verify-native` on iOS.
  - Apply note: light, dark, portrait, landscape, smallest and largest text, and the accessibility tree (three
    tab buttons with label, role and selected state, 54 pt high). The bar follows a switch to dark; the pages
    keep their light colours until #1265. German is not yet switchable. VoiceOver: tree checked, speech not
    heard. Run with the letter symbol that came before the avatar. With the avatar: light and a switch to dark
    on iOS 26.3, where the glass bar stays light over a light page, so one avatar serves both.
- [x] 3.4 The sweep over the touched paths: prettier, eslint, tests, typecheck, `expo export` for both
      platforms, `lint:unused`, `lint:duplication`, `lint:health`.
