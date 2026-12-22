# Tasks

Paths are under `apps/native/`. "Plan" is `openspec/changes/add-native-app`.

## 1. Rules, test first

- [x] 1.1 `src/shell/tabs.test.ts`, then `src/shell/tabs.ts`: the tab list and `barShape`. Rail at 840 dp wide
      and 480 dp high or more, pill below either, hidden while the path is a place sheet on a pill window.
      Seen red at 839, 840, 479 and 480 before the rule exists.
- [x] 1.2 Same files: `initials` of a username, two letters at most, empty for an empty name. Seen red first.

## 2. Navigation

- [x] 2.1 Add `expo-symbols` at the version of `bundledNativeModules.json`. Verify `npm ls react react-native`
      still lists one version of each.
  - Apply note: `@expo/ui` is not added. The router asks for 58.2.0, which the npm release-age rule refuses
    until it is a week old, so the bar holds the palette's five roles as hex for both schemes
    (`src/shell/barColors.ts`) until #1265 brings the theme module.
- [x] 2.2 `src/shell/TabItem.tsx`, `src/shell/ProfileIcon.tsx`, each with stories, and `src/shell/barInset.ts`
      (plan, decision 12). Styles passed to an `asChild` child are flat.
- [x] 2.3 `src/app/(tabs)/_layout.tsx`: the headless tabs on Android in both shapes, stock `NativeTabs` with
      three triggers elsewhere. A route layout, since a navigator cannot be shown as a story.
- [x] 2.4 `src/app/(tabs)/`: `explore`, `feed` and `profile` stacks with temporary pages, and the root index
      redirects to Explore.

## 3. Checks

- [x] 3.1 Android phone: content scrolls clear of the pill, a pushed page keeps the bar, the bar follows a
      runtime switch to dark, a place sheet hides the pill and closing it brings the pill back.
  - Apply note: seen on an Android 14 phone in a debug build, in portrait and landscape. A bare `TabList` is a
    safe-area view that pads the side insets, which pushed the tabs off centre in landscape, so both lists are
    `asChild` over a plain view. The indicator needs `overflow: 'hidden'` or it loses its corners when its fill
    changes.
- [x] 3.2 Resized display on a phone (a foldable's hinge and posture stay unproven): widening past 840 dp turns the
      pill into the rail and keeps the selected tab and its open page, and narrowing does the same.
- [x] 3.3 Profile icon with a synced name and before the name has synced.
  - Apply note: after a sign-out, which clears the local data, and a new sign-in the initial appeared within two
    seconds without a restart, so the icon follows the synced name. The person icon itself is seen as a story.
- [x] 3.4 iOS Simulator: the app starts and the three tabs switch.
- [x] 3.5 The sweep over the touched paths: prettier, eslint, tests, typecheck, `expo export` for both
      platforms, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [x] TalkBack pass on a real device, driven over adb with its speech shown on screen. Pill in portrait: the tabs
      say "selected. Explore. Tab", "Feed. Tab" and "Profile. Tab", the initial is not read, and activating a tab
      switches to it and says "selected". Not heard: the rail, and a position such as "1 of 3", which the tabs do
      not announce.
