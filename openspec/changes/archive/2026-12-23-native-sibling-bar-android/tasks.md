# Tasks

The stories of the iOS bar cover every state and are the same for Android.

## 1. Bar

- [x] 1.1 `routes_log` in `en.json` and `de.json`.
- [x] 1.2 The Android version of each part.
- [x] 1.3 `apps/native/AGENTS.md` and `add-native-app` task 10.3 say what is there and what is left.

## 2. Verification

- [x] 2.1 prettier, eslint, the native tests, typecheck, `lint:duplication`, `lint:unused`, `lint:health`; both
      platforms bundle, each with its own parts only.
- [x] 2.2 Android phone, in Storybook: light, dark, a long German label, the largest text, no siblings, no action, siblings
      that arrive late, landscape, reduced motion.
- [x] 2.3 The accessibility tree lists Previous, the position, Next and the primary action, in that order, and none of
      them while the bar is hidden. TalkBack says each button once.
- [x] 2.4 A keyboard's focus reaches the buttons, and skips them while the bar is hidden.
