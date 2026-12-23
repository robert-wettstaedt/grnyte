# Tasks

The stepping rule (`toSheetNav`) is tested in the library. The component has no test runner (`apps/native/AGENTS.md`),
so its states are stories, and `src/stories.test.ts` fails before they exist.

## 1. Bar

- [x] 1.1 `common_nextEntry` and `common_previousEntry` in `en.json` and `de.json`.
- [x] 1.2 `SiblingPill.tsx` and its parts, in the theme's colours and with the shared icons, and a story for each state.
- [x] 1.3 `useSpring`, a shared spring that answers to reduced motion.
- [x] 1.4 `apps/native/AGENTS.md` names the folder; `add-native-app` task 10.3 says what is left.

## 2. Verification

- [x] 2.1 prettier, eslint, the native and shared tests, typecheck, `lint:duplication`, `lint:unused`, `lint:health`.
- [x] 2.2 iOS 26 simulator, in Storybook: light, dark, a long German label, the largest text, no siblings, no action,
      siblings that arrive late.
- [x] 2.3 iOS 26 simulator, in a form sheet with test screens that are not committed: next and previous replace the
      screen, back returns to the place opened before, the bar leaves at the smallest height and comes back.
- [x] 2.4 The accessibility tree lists Previous, the position, Next and the primary action, in that order.
