---
name: grnyte-verify-native
description: Verify a new or changed screen or component of the native Expo app (apps/native) on iOS Simulator, Android emulator and devices. Use before handing back any native UI work, or when asked to test, verify or screenshot the Expo app, check dark mode, German, landscape, tablet, foldable, font scaling or accessibility (VoiceOver, TalkBack), or choose between a native and a custom component. The sibling of grnyte-verify, which covers the PWA.
---

# Verify in the native app

This applies to every new or changed screen and every new reusable component in `apps/native`, before handing back. Temporary screens under `src/temp/` are exempt. Conventions and build facts are in `AGENTS.md` and `apps/native/AGENTS.md`.

## Before building: native first

Take the first option that does the job:

1. Expo Router native navigation (stacks, tabs, sheets).
2. `@expo/ui` universal components.
3. `@expo/ui` platform-specific components (SwiftUI, Jetpack Compose).
4. React Native core.
5. Custom.

Consult the `expo-ui`, `expo-native-ui`, `expo-router`, `expo-design-system` and `expo-animation` skills, Apple's Human Interface Guidelines and Material 3 first. When you build something custom, say in the hand-back which native element you considered.

## Story first

A reusable component gets `<Name>.stories.tsx` beside it, one story per state, before it is wired into a screen. Verification walks the stories in the on-device Storybook, started with `npm run storybook -w @grnyte/native` (see `apps/native/AGENTS.md`).

## The matrix

Run at least this, on both iOS and Android. A layout-heavy screen deserves more.

1. **Baseline:** English, light, portrait, phone, default text.
2. **Each axis flipped once** from the baseline: dark, German, landscape, tablet, foldable (closed, half-open, open), smallest text, largest accessibility text.
3. **One worst case:** German, dark, largest text, landscape, smallest phone.

Every run also covers the accessibility tree: each control has a role and a label, the order makes sense, and touch targets are at least 44pt on iOS and 48dp on Android.

The app has no theme or language runtime yet, so copy comes from the English catalogue. Until they land, record dark or German as "not yet switchable" for a screen that cannot switch, and the issue that brings theme or language re-runs it.

### iOS

Prefer the `mcp__Claude_Code_iOS_Simulator__control` tool: `attach` first, then `launch`, `screenshot`, `inspect` (accessibility tree with frames in points), `tap`, `rotate`, `set_appearance` (light or dark), and `set_posture` (closed, half_open, open) with `posture` on an iPhone Duo. `simctl` covers the rest:

```sh
xcrun simctl list devicetypes                        # iPhone SE is the smallest phone; iPad and iPhone Duo are there too
xcrun simctl ui <UDID> appearance dark               # or light
xcrun simctl ui <UDID> content_size extra-small      # default: large; largest: accessibility-extra-extra-extra-large
xcrun simctl launch --terminate-running-process <UDID> rocks.grnyte.dev -AppleLanguages "(de)" -AppleLocale de_DE
```

The language arguments on that last line are unverified: the help confirms only that arguments reach the app. Without the tool, `idb` taps and types (memory: `idb-simulator-only`).

### Android

Use an emulator for every setting below, because a real phone is someone's daily device. Pass `-s <serial>` when more than one device is attached. The `adb` path and sandbox rules are in memory (`android-adb-under-sandbox`).

```sh
emulator -list-avds                                  # in the SDK's emulator folder; pick a small phone, a tablet and a foldable
adb shell cmd uimode night yes                       # or no
adb shell cmd locale set-app-locales rocks.grnyte.dev --locales de   # empty --locales resets; Android 13+
adb shell settings put system font_scale 2.0         # smallest 0.85, default 1.0
adb shell wm user-rotation lock 1                    # landscape; 0 is portrait, `free` restores
adb shell cmd device_state print-states              # foldable postures, then: cmd device_state state <id>
adb shell uiautomator dump /sdcard/window_dump.xml   # accessibility tree, bounds in pixels
adb shell cat /sdcard/window_dump.xml
adb shell wm density                                 # dp = pixels / (density / 160)
adb shell screencap -p /sdcard/verify.png            # then adb pull it and remove it
adb shell input tap <x> <y>                          # pixels; also: input swipe x1 y1 x2 y2 ms
```

The `font_scale` values that the Android settings screen offers, and whether the app's locale override takes effect without a declared locale list, are unverified: confirm on screen that the change arrived. Put every setting back when you are done.

## Screen readers

Check the tree with `inspect` or `uiautomator dump`. The VoiceOver and TalkBack pass on a real device is the human owner's. List it as an open item and never report it as done.

## Ground rules

- Simulator or emulator first. Ask for a real phone only for what they cannot show.
- Simulators and phones are shared between agent sessions. Say when you are done with them.
- Build as `apps/native/AGENTS.md` describes. A running app may be older than the source, so rebuild or reload before judging it.
- In a worktree the env comes from the shell, not a copied `.env`: start Metro and builds with `EXPO_NO_DOTENV=1`.
- Logins live in memory (`dev-test-login`), not here.
- Use real interactions: taps and gestures through the tools, never injected events.
- Never copy personal data off a device. Synthesize fixtures.

## Hand-back

Report a short table of the runs, screenshots of anything that looked wrong, and what you did not check and why.

| Axis | Platform | Result |
| --- | --- | --- |
| baseline | iOS | pass |
| German | Android | not yet switchable |

Open for the owner: screen-reader pass (VoiceOver, TalkBack).
