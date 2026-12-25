# Tasks

Paths are under `apps/native/src/forms/fields/`.

## 1. The parts

- [x] 1.1 `below` in `tapped/FieldRow.android.tsx`.
- [x] 1.2 `page/PageField.tsx`, `PageField.android.tsx`, `usePageField.ts` and `page.ts`, with stories: empty, one line, long, hint, missing.
- [x] 1.3 `page/TextPage.tsx` and `../useKeyboard.ts`, with stories: empty, long.
- [x] 1.4 `apps/native/AGENTS.md`: both in the list of fields.

## 2. Check

- [x] 2.1 A first picture on iPhone and Android for the maintainer.
- [x] 2.2 iPhone: light, dark, landscape, smallest and largest text, the accessibility tree.
- [x] 2.3 Android: the same without the smallest text, and TalkBack.
- [x] 2.4 Typing at the end and in the middle of a long text stays above the keyboard, upright and in landscape. Return
      starts a new line, from a hardware keyboard too.
- [x] 2.5 A tablet and a foldable.
- [x] 2.6 Prettier, eslint, vitest, the typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [x] `[blocks-PR]` iPhone: a long text opens with the caret behind the keyboard. Verify: reopen a text of 30 lines, show
      the keyboard again, turn the phone, tap a low line in landscape: the caret is in view.
- [x] `[blocks-PR]` Android: the same check.
- [x] `[blocks-PR]` iPhone: a line that wraps at the end of a long text, and Return there at the largest text, keep the
      caret in view.
- [x] `[blocks-PR]` iPhone: an empty text, one line and a text that just starts to scroll stand below the bar.
- [x] `[blocks-PR]` iPhone: a switch to dark or to another text size put the text from the page's start back and dropped
      what was typed since. Verify: type, switch each, type again: nothing is lost.
