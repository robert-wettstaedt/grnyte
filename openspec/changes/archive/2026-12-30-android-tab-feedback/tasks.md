# Tasks

Native paths are under `apps/native/src/`.

## 1. Build

- [x] 1.1 Mark `explore`, `feed` and `profile` as `filled` in the shared icon list and add their drawings. Verify: `icons/generate.test.ts` fails while a filled drawing equals its outline.
- [x] 1.2 Draw both looks, the growing indicator and the ripple in `shell/TabItem.tsx`, and the solid disc in `shell/ProfileIcon.tsx`, with stories. Verify: 2.1 and 2.2.

## 2. Check on a phone

- [x] 2.1 A recording of a tap, a long press beside the icon, quick changes between the tabs, and reduced motion. Verify: against the motion list in `design.md`.
- [x] 2.2 Bar and rail, light and dark, largest text, TalkBack. Verify: a screenshot of each; TalkBack reads name, tab and selected once.
- [x] 2.3 Fill the open tab's symbol in `app/(tabs)/_layout.tsx`. Verify: a screenshot of Explore and of Feed on an iPhone.
- [x] 2.4 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
