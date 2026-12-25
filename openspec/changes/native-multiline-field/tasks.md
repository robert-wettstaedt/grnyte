# Tasks

Paths are under `apps/native/src/`, `modules/caret` is `apps/native/modules/caret`.

## 1. Remove first

Subtraction pass: nothing in the field, its hooks or the two form bodies is in the way.

## 2. The field

- [x] 2.1 Create `forms/fields/text/lines/lineRange.ts`, test first and seen red, and `useLineRange.ts`: 3 to 12 lines, at
      most 3 in a low window on iPhone and one on Android, fewer with large text.
- [x] 2.2 Modify `forms/fields/text/field.ts`, `TextField.tsx` and `TextField.android.tsx`: `multiline`. The field grows,
      scrolls inside at the limit, and the return key adds a line.
- [x] 2.3 Modify `TextField.stories.tsx`: empty, filled, longer than it shows, required, last of many fields.

## 3. Above the keyboard

- [x] 3.1 iPhone: create `modules/caret` and `lines/useCaretInSight.ts`. In the story with many fields, the line being
      typed is visible after each new line, after turning the phone, at the limit, and in landscape with the largest
      text. The page jumps with reduced motion. Without the module nothing crashes.
- [x] 3.2 Android: create `lines/InSightContext.android.ts`, modify `FormBody.android.tsx`. The same on the phone, also when the
      keyboard opens on the field and when the phone is turned with the keyboard open.

## 4. Check

- [x] 4.1 Screenshots of every state on both systems, and a recording of the growth, shown to the maintainer.
- [x] 4.2 Both systems: light, dark, German, landscape, tablet, smallest and largest text, reduced motion,
      accessibility tree and TalkBack.
- [x] 4.3 Modify `apps/native/AGENTS.md`: `TextField` takes `multiline`, what `modules/caret` is for, and that iOS does not
      follow a growing field by itself.
- [x] 4.4 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:duplication`, `lint:unused`, `lint:health`, and
      `expo export` for both systems.
- [ ] 4.5 Foldable: closed, half open and open, in the story with many fields.
