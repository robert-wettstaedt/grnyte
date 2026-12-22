# Proposal

## Why

The native app has one stack and a debug screen. #1255 gives Android its top-level navigation: Explore, Feed
and Profile on a floating pill, and on a Material navigation rail on wide windows. The plan is `add-native-app`
(design decision 12, spec `navigation/native-tabs`); this change builds its Android part and cites it.

## What Changes

- A `(tabs)` route group under `src/app/` with `explore`, `feed` and `profile`, each a stack.
- Its layout holds the navigator. On Android: headless `expo-router/ui` tabs, one navigator in both shapes. A
  pill under 840 dp wide or 480 dp high, a rail from there. The pill hides while a map place sheet is open.
  Elsewhere: stock `NativeTabs` with the three triggers, so iOS keeps running. #1267 owns the iOS tabs.
- `src/shell/`: the breakpoint and sheet rule with its test, the tab item and the Profile icon with their
  stories, and `useBarInset`, the room a tab root leaves free under the pill.
- The Profile tab shows the person's initials, as the PWA's avatar does, and the person icon until the name
  has synced. grnyte has no avatar images.
- Temporary pages in the tab folders: a long list, a pushed page and a place sheet, to drive the checks. The
  debug screen moves to the Profile tab.
- New dependency: `expo-symbols` (tab icons).

Nothing here is client-breaking: no route a released build opens, no server call, no synced table changes.

## Non-goals

- The theme module (#1265) and the window size hook (#1266): the bar holds its colours as hex and its one
  breakpoint until they land.
- iOS tabs beyond the stand-in (#1267), stack headers (#1268), the real map sheet (#1272).
- The icon list of decision 25: the three tab icons are named in the tab list.
