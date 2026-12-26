# Tasks

## 1. The emoji

- [x] 1.1 Test first: create `apps/native/src/feed/reaction/emoji/search.test.ts`: too new emoji and parts are left out, the server's form, a search in both languages by the start of a word, every word needed, no word gives all, a group starts its own row.
- [x] 1.2 Create `search.ts`; export `normalizeEmoji` from `packages/shared/src/entities/feed/reaction/schema.ts`; add `emoji-picker-element-data` to `apps/native/package.json`. The tests of 1.1 pass.
- [x] 1.3 The nine titles as `reactions_emoji*` in both files of `packages/shared/messages/`.

## 2. The components

- [x] 2.1 Create `apps/native/src/ui/sheet/Sheet.tsx` with `Sheet.stories.tsx`: as high as its content, and tall with a list. `apps/native/src/ui/README.md` and `apps/native/AGENTS.md` name it.
- [x] 2.2 Create `SearchField.tsx`, `EmojiCells.tsx`, `EmojiGrid.tsx`, `EmojiSearch.tsx`, `EmojiSheet.tsx` with `EmojiSheet.stories.tsx` in `apps/native/src/feed/reaction/emoji/`: opens with and without an emoji of the reader's own; a choice closes it.
- [x] 2.3 Test first: `grid/places.test.ts`: where each row starts, and which group is looked at. Then `places.ts`, `useGroup.ts`, `groups.ts`, `GroupBar.tsx` and `EmojiList.tsx`, with `EmojiGrid.stories.tsx`, and the seven icons in `packages/shared/src/theme/icons.ts`, the web's map and the app's generated files.

## 3. Verification

- [x] 3.1 Prettier, eslint, the tests and typechecks of the three packages, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 3.2 On both platforms: opening, scrolling at both heights, searching with the keyboard open and its last result in reach, no match, choosing, closing in every way with one `onClose`, light and dark, German, large text, landscape, a turn while it is open, opening again while it closes, a tablet or a wide window for both kinds of sheet, a screen reader.
- [x] 3.3 A recording on both platforms with reduced motion too, against the table in the design. First pictures go to the owner.
- [x] 3.4 The category bar on both platforms: jumps at both heights without an empty frame, the mark while scrolling and after a tap on a rolling list, search and keyboard, light and dark, German, large text, landscape and a turn, reduced motion.

Not checked: VoiceOver by ear (the accessibility tree was read instead).
