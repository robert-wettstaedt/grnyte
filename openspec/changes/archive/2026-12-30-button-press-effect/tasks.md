# Tasks

Native paths are under `apps/native/src/`.

## 1. The effect

- [x] 1.1 `PressableButton`, `useButtonPress` and `onNextFrame` in `ui/press/`, with stories. `PressableRow` uses `onNextFrame`. Verify: in the story a quick tap, a hold and a scroll behave as the spec says, on both systems.

## 2. The buttons

- [x] 2.1 On a page: `RowActions`, `MediaTile`, `TopoPicture`, `Chip`, `EmojiCells`, `RecentList`, the avatars of `AscentRow` and `FeedEntry`, `AscentTypeField.android`. Verify: their stories look the same as before while nothing is pressed.
- [x] 2.2 Fixed or floating: `Step`, `PrimaryAction`, `StatusPill`, `ToastAction`, `ToastCard`, `CreditCorner`, `SearchField`, `GroupBar`, `SettingsButton.android`. Verify: the same.
- [x] 2.3 On glass and by hand: `CloseButton`, `SourcePreview`, the arrow of `EditEntry`. Verify: a quick tap on `RoundButton`, the cross and the source shows Apple's effect, and the arrow shows its ripple on Android and is never left dim.
- [x] 2.4 Verify: `grep` finds no `Pressable` with a press state of its own. Name the component in `apps/native/AGENTS.md`.
- [x] 2.5 Record a quick tap on an action tile, a form's button and the quick reactions of Expo UI on both systems. Verify: each shows an effect, or gets one here, with `x-paths` widened first.

## 3. Check in the app

- [x] 3.1 A first look on iPhone and Android for the maintainer, with a recording.
- [x] 3.2 A short tap on each part recorded, with reduced motion too, checked against the table in `design.md`; a scroll that starts on a photo; the time to open the emoji sheet.
- [x] 3.3 Light and dark, English and German, largest text, accessibility tree and TalkBack.
- [x] 3.4 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
