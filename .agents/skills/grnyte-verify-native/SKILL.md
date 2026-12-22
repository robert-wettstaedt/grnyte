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

## Errors and warnings

Read every error and warning the app shows as a toast or a red screen, and every `ERROR` and `WARN` line in the Metro
log. Trace each to its cause and fix it. Hiding one, for example with `LogBox.ignoreLogs`, is not a fix. Report one
that comes from outside your change with its text.

## Screen readers

The screen-reader pass is yours, not the human owner's. Never list it as open for them. You may switch TalkBack on
for it on the owner's phone, and you switch it off again afterwards.

Check the tree first with `inspect` or `uiautomator dump`: label, role, state and touch area.

TalkBack, on a real Android phone over adb. It cannot be heard, so make it write what it says:

```bash
adb shell settings get secure enabled_accessibility_services   # note both values, to put them back
adb shell settings get secure accessibility_enabled
adb shell am start -n com.google.android.marvin.talkback/com.android.talkback.TalkBackPreferencesActivity
# With TalkBack still off, tap through: Advanced settings, Developer settings, Display speech output.
adb shell settings put secure enabled_accessibility_services com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService
adb shell settings put secure accessibility_enabled 1
adb shell input keyevent KEYCODE_TAB     # moves focus to the next control; TalkBack says it
adb shell input keyevent KEYCODE_ENTER   # activates the focused control
```

- Each announcement shows for about a second as a dark box at the bottom of the screen, and the focused control gets a
  green frame. Take the screenshot within a second of the key press.
- `input tap` and `input swipe` reach the app directly while TalkBack is on. They do not explore by touch or move
  TalkBack's focus, so move it with the Tab key.
- On a form the first Tab can land in the password manager's autofill popup, and a volume panel can open over the
  app. Close them with Back and check the green frame is on the app's control before you read the announcement.
- Check that each control says its label, role and state, that nothing decorative is read, and that activating it
  does what a tap does.
- Afterwards switch "Display speech output" off, then put both settings back: `settings put secure
  enabled_accessibility_services <noted value>` (`null` if it was null) and `accessibility_enabled <noted value>`.

VoiceOver does not run in the iOS Simulator and cannot be driven on a phone. On iOS the tree from `inspect` is the
check. Report it as "tree checked, speech not heard", and do not hand the rest to the owner.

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

The screen-reader pass belongs in the table, as a run of yours.
