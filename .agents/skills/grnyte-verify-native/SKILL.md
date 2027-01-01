---
name: grnyte-verify-native
description: Verify a new or changed screen or component of the native Expo app (apps/native) on the iOS Simulator and a real Android phone. Use before handing back any native UI work, or when asked to test, verify or screenshot the Expo app, check dark mode, German, landscape, tablet, foldable, font scaling or accessibility (VoiceOver, TalkBack), or choose between a native and a custom component. The sibling of grnyte-verify, which covers the PWA.
---

# Verify in the native app

Every new or changed screen and every new reusable component in `apps/native` goes through this before handing back. Temporary screens under `src/temp/` are exempt.

Read `apps/native/AGENTS.md` first, because it does not load by itself. Its section "UI" says what comes before building: guidelines, native controls, a story per state. Verification walks those stories in the on-device Storybook, started with `npm run storybook -w @grnyte/native`.

## Ground rules

- iOS: simulator first. Ask for a real iPhone only for what it cannot show.
- Android is checked on a real phone, never on an emulator.
- Simulators, the phone and the build are shared between agent sessions: take and release them as "Shared slots" says.
- A running app may be older than the source, so rebuild or reload before judging it.
- Logins live in memory (`dev-test-login`), not here.
- Use real interactions: taps and gestures through the tools, never injected events.
- Never copy personal data off a device. Synthesize fixtures.

## The matrix

Run at least this, on both iOS and Android. A layout-heavy screen deserves more.

1. **Baseline:** English, light, portrait, phone, default text.
2. **Each axis flipped once** from the baseline: dark, German, landscape, tablet, foldable (closed, half-open, open; iPhone Duo only), smallest text, largest accessibility text.
3. **One worst case:** German, dark, largest text, landscape, smallest phone.

Every run also covers the accessibility tree: each control has a role and a label, the order makes sense, and touch targets are at least 44pt on iOS and 48dp on Android.

The app follows the system's language for it and the system's appearance, so neither needs a rebuild.

`node apps/native/scripts/check-sheet.mjs` photographs a story or path on a simulator and the phone in both languages, orientations and appearances, and puts the 16 pictures on one labelled sheet. Use it for those variants instead of single steps; its first lines say how. Text sizes, tablet and foldable are not in it.

### iOS

Prefer the `mcp__Claude_Code_iOS_Simulator__control` tool where a session has it: `attach` first, then its other actions, `set_posture` for an iPhone Duo included. Where it is absent, `simulator.md` beside this file covers the same ground. `simctl` does the rest:

```sh
xcrun simctl list devicetypes                        # iPhone SE is the smallest phone; iPad and iPhone Duo are there too
xcrun simctl ui <UDID> content_size extra-small      # default: large; largest: accessibility-extra-extra-extra-large
xcrun simctl launch --terminate-running-process <UDID> rocks.grnyte.dev -AppleLanguages "(de)" -AppleLocale de_DE
```

The language arguments hold for that launch only; `"(fr, de)"` sets a list. Changing the language in the Settings app is a separate check, because the system then restarts the app itself.

### Android

Use the shared phone, taken with `phone.sh` ("The shared phone"). Pass `-s <serial>` when more than one device is attached. The `adb` path and sandbox rules are in memory (`android-adb-under-sandbox`).

```sh
adb shell cmd uimode night yes                       # or no
adb shell cmd locale set-app-locales rocks.grnyte.dev --locales de   # empty --locales resets
adb shell settings put system font_scale 2.0         # smallest 0.85, default 1.0
adb shell wm user-rotation lock 1                    # landscape; 0 is portrait, `free` restores
adb shell wm size 1600x2560                          # a tablet's window, together with the next line
adb shell wm density 320                             # dp = pixels / (density / 160); without a value it prints the current one
adb shell uiautomator dump /sdcard/window_dump.xml   # accessibility tree, bounds in pixels
adb shell cat /sdcard/window_dump.xml
adb shell screencap -p /sdcard/verify.png            # then adb pull it and remove it
adb shell input tap <x> <y>                          # pixels; also: input swipe x1 y1 x2 y2 ms
```

Confirm on screen that each change arrived, and put every setting back when you are done. `phone.sh return` does that for all of these except the app's language. `wm size reset` and `wm density reset` end the tablet window. Name the foldable postures as not checked on Android in the hand-back.

## Errors and warnings

Read every error and warning the app shows as a toast or a red screen, and every `ERROR` and `WARN` line in the Metro log. Trace each to its cause and fix it. Hiding one, for example with `LogBox.ignoreLogs`, is not a fix. Report one that comes from outside your change with its text.

## Screen readers

The screen-reader pass is yours, not the human owner's. Never list it as open for them. You may switch TalkBack on for it on the owner's phone, and you switch it off again afterwards.

Check the tree first with `inspect` or `uiautomator dump`: label, role, state and touch area.

**iOS:** VoiceOver does not run in the simulator and cannot be driven on a phone, so the tree is the check. Report it as "tree checked, speech not heard".

**Android:** TalkBack cannot be heard over adb, so make it write what it says. Start the app, then:

```sh
adb shell am start -n com.google.android.marvin.talkback/com.android.talkback.TalkBackPreferencesActivity
# With TalkBack still off, tap through: Advanced settings, Developer settings, Display speech output. Then open the app again.
adb shell settings put secure enabled_accessibility_services com.google.android.marvin.talkback/com.google.android.marvin.talkback.TalkBackService
adb shell settings put secure accessibility_enabled 1
```

- Move the focus with a virtual touchscreen: memory (`talkback-hid-keyboard`) has a script that writes the touches to a file; `adb push` it to `/data/local/tmp` and run `adb shell hid <its path there>`. Rest about 1.2 seconds on a control to focus it, double-tap to activate it, and give every touch a new X and a new Y.
- `input tap` and `input swipe` go past TalkBack, and the Tab key skips Compose content such as the Material snackbar.
- Each announcement shows for about a second as a dark box at the bottom of the screen, and the focused control gets a green frame. Take the screenshot within that second.
- The password manager's autofill popup or a volume panel can open over the app. Close it with Back and check the green frame is on the app's control before you read the announcement.
- `input text` loses characters while TalkBack is on: type with it off, then switch it on to listen. When the focus enters or leaves a text field, a keyboard announcement replaces the control's line, so capture about 0.9 seconds after the focus moved.
- Check that each control says its label, role and state, that nothing decorative is read, and that activating it does what a tap does.
- Afterwards switch "Display speech output" off by hand and check that it is off. `phone.sh return` switches TalkBack itself off, but not this.

## Shared slots

`node scripts/slots/cli.mjs` gives the phone, each shared simulator, the native build (Gradle, Xcode, `expo run`, `pod install`) and the full check to one session at a time. Metro, bundling and single test files need no slot.

```sh
node scripts/slots/cli.mjs take <slot>      # in the background, it wakes you once the slot is yours: build, phone, or a kind of simulator such as iphone
node scripts/slots/cli.mjs keep <slot>      # at least every 10 minutes while you hold it, also during a build or while you wait for another slot
node scripts/slots/cli.mjs release <slot>   # as soon as you are done
node scripts/slots/cli.mjs status           # who holds what
```

- **Order:** `build`, then one simulator, then `phone`. To take an earlier one or another simulator, release what comes later first, or two sessions wait for each other. After every wait, `keep` what you already held before you touch it: it may be gone.
- **Build:** run `keep build 30` in the background, and `keep` the simulator right before an iOS build starts. Start the build as a call of its own. Release `build` when it is done, before you wait for the phone.
- **A `keep` that fails** means the slot is no longer yours: stop using the device, and take it again before you go on. Use the name that `take` printed, not the kind.
- **Simulators:** use a shared one, by the UDID that `take` printed, for `attach` too. Create one of your own (`grnyte-<issue>`, "Cleaning up") only when the owner asks for it, because the script's limit does not count it. Report a kind that the script does not have as not checked.
- **A shared simulator** may still have the last holder's settings. After the take, boot it and set the baseline, always by UDID, because `booted` can mean another session's: light, default text, portrait, an iPhone Duo open, and your own Metro port. Install your build over the one that is there. Before the release, sign out if you signed in against a stack of your own, put the settings back and run `xcrun simctl shutdown <UDID>`. Never erase or delete it.
- **Reviewers and other subagents** share your slots. Take the device before you start one and give it the slot's name, the UDID and the Metro port. It repeats `keep` while it drives and never takes or releases a slot. For the next device of the matrix it reports back, you swap the slot and resume it. One subagent at a time uses a device.

## Build and run

- Take the `build` slot first ("Shared slots").
- Run `./gradlew app:assembleDebug …`, `npx expo run:ios …`, `adb install …`, `adb reverse …` and `phone.sh …` each as its own command, typed that way. A sandbox exception applies only when it covers every command in the call, and a permission rule matches the text as typed, so with `cd <dir> &&`, a pipe, a redirect or an env prefix the call stays sandboxed or stops on a prompt. Before `expo run:ios` an env prefix such as `CI=1` was fine. Change folder in a call of its own, in a worktree shell with `builtin cd -q <absolute path>`.
- Android: in `apps/native/android`, `./gradlew app:assembleDebug -PreactNativeArchitectures=arm64-v8a --offline --no-daemon`. A reused Gradle daemon does not find `node`, and `--offline` works once the dependencies are cached. The APK lands in `app/build/outputs/apk/debug/`.
- iOS: `npx expo run:ios --device <UDID> --no-bundler`, on the simulator you hold. Run it as a background task, which keeps the output a redirect would. Sandboxed, devicectl and the Swift package manager fail. The simulator tool's `build` action always refuses with "strict sandbox": expected, not a reason to stop.
- A debug build loads its JavaScript from Metro, and its env with it, so a JavaScript-only change needs Metro restarted and the app relaunched, not a build, and only Metro needs `EXPO_NO_DOTENV=1`. Point the app at your Metro:
  - Android asks the phone's port 8081: `adb reverse tcp:8081 tcp:<your port>`.
  - iOS: `xcrun simctl launch --terminate-running-process <UDID> rocks.grnyte.dev -RCT_jsLocation localhost:<your port>`, which can hang while the Mac is busy. To keep the port across launches: `xcrun simctl spawn <UDID> defaults write rocks.grnyte.dev RCT_jsLocation localhost:<your port>`, then relaunch, and `defaults delete` it afterwards.

## The shared phone

One real Android phone serves every session, and every checkout builds the same app id, so each handover replaces the installed app. Its data and login stay: before you return the phone, run `adb shell pm clear rocks.grnyte.dev` if you signed in against a stack of your own. Use it once for the first look at visible UI and once for the full matrix, after the code review is clean, and besides that only to look at other apps when the user asked for it (`/ux-research`). Each time, `take phone` first ("Shared slots") and `release phone` after `phone.sh return`.

```sh
.agents/skills/grnyte-verify-native/phone.sh take <metro port> [build.apk] [port...]
.agents/skills/grnyte-verify-native/phone.sh return   # --force: you hold the phone slot, and the session before you did not return it
```

`take` refuses unless this checkout's Metro answers on the port. It saves display size, density, font scale, rotation, night mode, the screen-reader settings and the port mappings on the phone, points the phone's 8081 at your Metro, maps each further port to itself (API, auth, sync), installs the APK if you pass one and wakes the phone. `return` puts all of it back and switches the display off.

- A build from before #1421 restarts the whole React app when density or font scale changes; a newer one keeps running.
- The phone holds all background jobs ("Force all apps standby: true" in `dumpsys jobscheduler`): `cmd jobscheduler run -f` leaves a job waiting until the app is exempted for a moment with `cmd deviceidle tempwhitelist`. After `am kill`, WorkManager treats the first start as a force-stop and only reschedules, so run the job a second time in that process.
- Cleanup after a merge never touches the phone: another session may hold it, and the next `take` replaces the app.
- After a sign-in form is submitted, the password manager's sheet takes the focus and `uiautomator dump` comes back empty. Close the sheet first.

## Cleaning up

Name what you create after the issue, or nobody can tell later whose it is: `grnyte-<issue>`, or `grnyte-<issue>-<role>` when there are several. That covers simulators of your own (`xcrun simctl create grnyte-<issue> "<device type>"`), Docker containers, networks, volumes and image tags, and files in the temp folder. While an issue has two worktrees, use the worktree's name in place of the number.

```sh
.agents/skills/grnyte-verify-native/cleanup.sh list <issue>     # what is there, with sizes; deletes nothing
.agents/skills/grnyte-verify-native/cleanup.sh builds <issue>   # native builds only
.agents/skills/grnyte-verify-native/cleanup.sh all <issue>      # those, bundlers, simulator, Docker, temp files; the branch once its worktree is gone
```

- **While the owner is around, builds stay until the merge.** A rebuild costs more than the space. `builds` is for overnight work or an owner who is away, once the pull request is open and its checks are done. The next iOS build runs `pod install` again.
- **"Merged, clean everything up" means `all`.** In this order:
  1. Run `list` and keep what is worth keeping: files git ignores, `docs/` for one, go with the worktree.
  2. Run `all` from your worktree. When it refuses, stop.
  3. Leave with ExitWorktree (`remove`). A squash merge makes that tool ask for `discard_changes: true`: pass it only when `all` did not refuse. The tool refuses a worktree you left once and came back to: leave with `keep` instead. After that, or when you never were in it, run `git worktree remove .claude/worktrees/<name>` from the main checkout.
  4. Run `all` once more from the main checkout, with the worktree's full name: that takes the branch.
- **`git worktree remove` is a call of its own**: no `git -C`, no `&&`, never `--force`. The sandbox stops it halfway, with tracked files already deleted, unless the owner lists `git worktree remove *` under `sandbox.excludedCommands`. Check that before you run it; without the entry, give the owner the command.
- **`Next:` lines are yours to do, not to pass on.** The one exception is `git worktree remove` without its settings entry (above).
- **Processes:** the sandbox hides them from the script, so it names a `pgrep` call. Run it as printed, with no quotes, pipe or `&&`, and with no other command beside it.
  - It finds something: stop what you started yourself with TaskStop. Tell the owner about the rest, each with its `kill <pid>`. Leave out the shell lines (`/bin/zsh -c ...`) that only wrap a command.
  - Exit code 1: nothing runs. Say nothing.
  - Exit code 3: the owner's settings lack `pgrep -fl .claude/worktrees/*` under `sandbox.excludedCommands`. One short line at most, and no command for the owner to run.
- `Left` and `Note:` lines are what it cannot tie to the issue or could not check. Pass those on. Never delete such an item yourself, and never run a Docker or simulator prune.
- An iOS build lands in `apps/native/ios/build/DerivedData` (`app.config.ts`). A checkout generated before that still builds into Xcode's own folder, which the sandbox hides until the owner allows it under `sandbox.filesystem`.

## Hand-back

Report a short table of the runs, your screen-reader pass included, screenshots of anything that looked wrong, and what you did not check and why.

| Axis     | Platform | Result |
| -------- | -------- | ------ |
| baseline | iOS      | pass   |
| dark     | Android  | pass   |
