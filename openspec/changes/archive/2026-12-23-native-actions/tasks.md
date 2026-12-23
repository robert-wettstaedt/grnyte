# Tasks

Subtraction found nothing to remove: no screen has a row or a menu yet.

## 1. Rules

- [x] 1.1 `apps/native/src/actions/rules/entries.ts` (create) with `entries.test.ts` first: a case per role and screen of
      decision 27's table, a person outside the region, a single block, each screen's row. A place without a
      location is the row's `NoLocation` story.

## 2. Action row

- [x] 2.1 `ActionTile` and `ActionRow` with stories (create). Every text comes from the catalogue; no new key.
- [x] 2.2 Favorite has no pending state: it draws the device's own row, which a queued save changes at once and a
      refused one takes back. While the favorites load the tile is dimmed, shows no count and takes no press.
- [x] 2.3 `apps/native/src/feedback/haptics.ts` (create) over `expo-haptics`: a light tap when a favorite is set,
      none when it is removed.

## 3. Native tiles and more menu

- [x] 3.1 `@expo/ui` 58.2.0, which `develop` brings by now.
- [x] 3.2 `ActionTile` is a native button. The face (icon, count, the main one's label) is one component from Expo UI's
      shared parts. The button around it is one per platform: the shared `Button` has no inner padding to set on
      Android. On Android a tile that switches is Material's `ToggleButton`, which says that it is on and turns from
      round to square.
- [x] 3.3 `nativeIcon` takes the filled state: `bookmark.fill`, and the filled drawable on Android.
- [x] 3.4 `rules/menu.ts` (create), its test first: an entry's label and icon per screen, Delete destructive. `route`
      and `folder-input` get the platform symbols they lacked.
- [x] 3.5 `MoreMenu` with stories (create), nothing without entries. It is SwiftUI's `Menu` and Compose's
      `DropdownMenuPopup` around the same face, not `@expo/ui/community/menu`: that one's button is a React Native
      view, which on iOS a native button inside it cannot open.
- [x] 3.6 One labelled main button and small round ones, instead of equal tiles with an icon over a label. Each is
      only as wide as what it shows. The order and the menu's groups have their tests first.
- [x] 3.7 The change between saved and not saved moves: Material's own toggle button on Android, the system's symbol
      replacement on iOS. Seen on film on both, and with animations switched off.

## 4. Verification

- [x] 4.1 The row on an iPhone simulator: light, dark, English, German, largest text, landscape, five tiles on
      320 pt; the accessibility tree. Done before the shared theme and icons, so 4.2 repeats it.
- [x] 4.2 The native tiles and the menu on an iPhone simulator: light, dark, German, landscape, the largest text set
      while the row was on screen, the accessibility tree, opening the menu and picking from it. Found and fixed:
      uneven labels, no padding at the largest text, edge tiles shrunk by the notch in landscape, a lower wide tile.
      Repeated for 3.6.
- [x] 4.3 The same on the Android phone, TalkBack included. Found and fixed: names read twice, a switch that did not
      say its state, "not selected" before every menu entry, round buttons stretched to their target's width.
- [x] 4.4 A review round over sections 2 and 3: two small Android findings, fixed, then clean.
- [x] 4.5 The vibration on the Android phone in a debug build, read from its vibration log: on every save, never on a
      removal.
- [x] 4.6 Tick 10.4 of `add-native-app` and archive this change.

## Discovered

- [later] #1325 See the vibration, the buttons and the menu in a Release build too, the only one that is shrunk. Planned as
  one build together with the next native changes.
