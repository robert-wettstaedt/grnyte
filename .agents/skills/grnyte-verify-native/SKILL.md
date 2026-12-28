---
name: grnyte-verify-native
description: Verify a new or changed screen or component of the native Expo app (apps/native) on iOS Simulator, Android emulator and devices. Use before handing back any native UI work, or when asked to test, verify or screenshot the Expo app, check dark mode, German, landscape, tablet, foldable, font scaling or accessibility (VoiceOver, TalkBack), or choose between a native and a custom component. The sibling of grnyte-verify, which covers the PWA.
---

# Verify in the native app

This applies to every new or changed screen and every new reusable component in `apps/native`, before handing back. Temporary screens under `src/temp/` are exempt. Conventions and build facts are in `AGENTS.md` and `apps/native/AGENTS.md`.

## Before building

Follow "Guidelines first" and "Native first" in `apps/native/AGENTS.md`, section "UI".

## Story first

A reusable component gets `<Name>.stories.tsx` beside it, one story per state, before it is wired into a screen. Verification walks the stories in the on-device Storybook, started with `npm run storybook -w @grnyte/native` (see `apps/native/AGENTS.md`).

## The matrix

Run at least this, on both iOS and Android. A layout-heavy screen deserves more.

1. **Baseline:** English, light, portrait, phone, default text.
2. **Each axis flipped once** from the baseline: dark, German, landscape, tablet, foldable (closed, half-open, open), smallest text, largest accessibility text.
3. **One worst case:** German, dark, largest text, landscape, smallest phone.

Every run also covers the accessibility tree: each control has a role and a label, the order makes sense, and touch targets are at least 44pt on iOS and 48dp on Android.

The app follows the system's language for it, so German is a switch per platform (below), with no rebuild. It follows the system's appearance too.

### iOS

Prefer the `mcp__Claude_Code_iOS_Simulator__control` tool: `attach` first, then `launch`, `screenshot`, `inspect` (accessibility tree with frames in points), `tap`, `rotate`, `set_appearance` (light or dark), and `set_posture` (closed, half_open, open) with `posture` on an iPhone Duo. `simctl` covers the rest:

```sh
xcrun simctl list devicetypes                        # iPhone SE is the smallest phone; iPad and iPhone Duo are there too
xcrun simctl ui <UDID> appearance dark               # or light
xcrun simctl ui <UDID> content_size extra-small      # default: large; largest: accessibility-extra-extra-extra-large
xcrun simctl launch --terminate-running-process <UDID> rocks.grnyte.dev -AppleLanguages "(de)" -AppleLocale de_DE
```

The language arguments hold for that launch only; `"(fr, de)"` sets a list. Changing the language in the Settings app is a separate check, because the system then restarts the app itself. Without the tool, `idb` taps and types (memory: `idb-simulator-only`).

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
- `input text` loses characters while TalkBack is on: type with it off, then switch it on to listen. When the focus
  enters or leaves a text field, a keyboard announcement replaces the control's line, so capture about 0.9 seconds
  after the key press.
- Check that each control says its label, role and state, that nothing decorative is read, and that activating it
  does what a tap does.
- Afterwards switch "Display speech output" off. `phone.sh return` puts both settings back (see "The shared phone").

VoiceOver does not run in the iOS Simulator and cannot be driven on a phone. On iOS the tree from `inspect` is the
check. Report it as "tree checked, speech not heard", and do not hand the rest to the owner.

## Ground rules

- Simulator or emulator first. Ask for a real phone only for what they cannot show.
- Simulators and phones are shared between agent sessions. Ask before you use one, and say when you are done with it.
- Build as `apps/native/AGENTS.md` describes. A running app may be older than the source, so rebuild or reload before judging it.
- In a worktree the env comes from the shell, not a copied `.env`: start Metro and builds with `EXPO_NO_DOTENV=1`.
- Logins live in memory (`dev-test-login`), not here.
- Use real interactions: taps and gestures through the tools, never injected events.
- Never copy personal data off a device. Synthesize fixtures.

## Build and run

- One native build runs at a time across agent sessions (Gradle, Xcode, `expo run`, `pod install`). Ask before you start one and say when it ends. Metro, bundling, lint and tests run in parallel.
- Run `./gradlew app:assembleDebug …`, `adb install …`, `adb reverse …` and `phone.sh …` each as its own command, typed that way. A sandbox exception applies only when it covers every command in the call, and a permission rule matches the text as typed, so with `cd <dir> &&`, a pipe, a redirect or an env prefix the call stays sandboxed or stops on a prompt. Change folder in a call of its own, in a worktree shell with `builtin cd -q <absolute path>`.
- Android: in `apps/native/android`, `./gradlew app:assembleDebug -PreactNativeArchitectures=arm64-v8a --offline --no-daemon`. A reused Gradle daemon does not find `node`, and `--offline` works once the dependencies are cached. The APK lands in `app/build/outputs/apk/debug/`.
- iOS: `npx expo run:ios --device <UDID> --no-bundler`, on the simulator you were given ("The shared simulators"), as a bare call too: sandboxed, devicectl and the Swift package manager fail. An env prefix such as `CI=1` was fine for this one. Run it as a background task, which keeps the output a redirect would. The simulator tool's `build` action always refuses with "strict sandbox": expected, not a reason to stop.
- A debug build loads its JavaScript from Metro, and its env with it, so a JavaScript-only change needs Metro restarted and the app relaunched, not a build, and only Metro needs `EXPO_NO_DOTENV=1`. Android asks the phone's port 8081: `adb reverse tcp:8081 tcp:<your port>`. iOS: `xcrun simctl launch --terminate-running-process <UDID> rocks.grnyte.dev -RCT_jsLocation localhost:<your port>`, which can hang while the Mac is busy. To keep the port across launches: `xcrun simctl spawn <UDID> defaults write rocks.grnyte.dev RCT_jsLocation localhost:<your port>`, then relaunch, and `defaults delete` it afterwards.

## The shared phone

One real Android phone serves every session, and every checkout builds the same app id, so each handover replaces the installed app. Its data and login stay: before you return the phone, run `adb shell pm clear rocks.grnyte.dev` if you signed in against a stack of your own. Use it once, after the code review is clean, and ask for it first.

```sh
.agents/skills/grnyte-verify-native/phone.sh take <metro port> [build.apk] [port...]
.agents/skills/grnyte-verify-native/phone.sh return   # --force returns it for a session that is gone
```

`take` refuses unless this checkout's Metro answers on the port. It saves display size, density, font scale, rotation, night mode, the screen-reader settings and the port mappings on the phone, points the phone's 8081 at your Metro, maps each further port to itself (API, auth, sync), installs the APK if you pass one and wakes the phone. `return` puts all of it back and switches the display off. Then say the phone is free.

- A build from before #1421 restarts the whole React app when density or font scale changes; a newer one keeps running.
- The phone holds all background jobs ("Force all apps standby: true" in `dumpsys jobscheduler`): `cmd jobscheduler run -f` leaves a job waiting until the app is exempted for a moment with `cmd deviceidle tempwhitelist`. After `am kill`, WorkManager treats the first start as a force-stop and only reschedules, so run the job a second time in that process.
- Cleanup after a merge never touches the phone: another session may hold it, and the next `take` replaces the app.
- After a sign-in form is submitted, the password manager's sheet takes the focus and `uiautomator dump` comes back empty. Close the sheet first.

## The shared simulators

Four simulators serve every session: `grnyte-shared-iphone-1`, `grnyte-shared-iphone-2`, `grnyte-shared-ipad-1` and `grnyte-shared-ipad-2`. The owner allowed them for good in the desktop app's simulator panel, and every new simulator asks them again, so do not create your own. One session uses a simulator at a time, and nothing stops a second one, so ask whoever hands out the shared phone and builds (a project's coordinator, else the owner) and touch only the one you were given. A booted one may be in use: never shut it down or wipe it on your own judgement.

```sh
xcrun simctl list devices | grep grnyte-shared       # the UDIDs, and which are booted
xcrun simctl shutdown <UDID>                         # only the one you were given; an error when it is off: fine
xcrun simctl erase <UDID>                            # the last session's app, login, language and text size
```

Wipe it when you take it, not when you return it: a session can stop without tidying up. The permission survives the wipe. Then `attach` boots it. Install your own build and set your own Metro port ("Build and run"), because every checkout builds the same app id and an app without a port loads whatever serves 8081. A build you already have goes on a further simulator without a new one: `xcrun simctl install <UDID> <path>`, with the path from `find apps/native/ios/build/DerivedData -name '*.app' -path '*-iphonesimulator/*' -prune`.

When you are done, or while you plan or wait for the owner or a review that does not drive the app: `detach`, `xcrun simctl shutdown <UDID>`, and say it is free. Never delete one: the permission goes with it. `cleanup.sh` leaves them alone. For a review that drives the app, keep the simulator and give the reviewer its UDID and your Metro port. The reviewer uses it as it is, without a wipe or a shutdown, and it stays yours until the loop ends.

A device they do not cover, such as the foldable or the smallest phone, is a simulator of your issue ("Cleaning up" has its name). It asks the owner for permission.

## Cleaning up

Name what you create after the issue, or nobody can tell later whose it is: `grnyte-<issue>`, or `grnyte-<issue>-<role>` when there are several. That covers simulators for a special device (`xcrun simctl create grnyte-<issue>-<role> "<device type>"`), Docker containers, networks, volumes and image tags, and files in the temp folder. While an issue has two worktrees, use the worktree's name in place of the number.

```sh
.agents/skills/grnyte-verify-native/cleanup.sh list <issue>     # what is there, with sizes; deletes nothing
.agents/skills/grnyte-verify-native/cleanup.sh builds <issue>   # native builds only
.agents/skills/grnyte-verify-native/cleanup.sh all <issue>      # those, bundlers, its own simulators, Docker, temp files; the branch once its worktree is gone
```

- **While the owner is around, builds stay until the merge.** A rebuild costs more than the space.
- **`builds`** is for overnight work or an owner who is away, once the pull request is open and its checks are done. The next iOS build runs `pod install` again. The packages Xcode downloaded stay.
- **"Merged, clean everything up" means `all`.** Run `list` first and keep what is worth keeping: files git ignores, `docs/` for one, go with the worktree. Then, in this order:
  1. Run `all` from your worktree. When it refuses, stop.
  2. Leave with ExitWorktree (`remove`). A squash merge makes that tool ask for `discard_changes: true`: pass it only when `all` did not refuse. The tool refuses a worktree you left once and came back to: leave with `keep` instead. After that, or when you never were in it, run `git worktree remove .claude/worktrees/<name>` from the main checkout.
  3. Run `all` once more from the main checkout, with the worktree's full name: that takes the branch.
- **`git worktree remove` is a call of its own**: no `git -C`, no `&&`, never `--force`. The sandbox stops it halfway, with tracked files already deleted, unless the owner lists `git worktree remove *` under `sandbox.excludedCommands`. Check that before you run it; without the entry, give the owner the command. The script never removes the worktree itself for the same reason.
- From outside a worktree, both deleting modes want its full name, because an issue can have two.
- `all` refuses a worktree with uncommitted or unpushed work. Both refuse one that another session holds.
- **`Next:` lines are yours to do, not to pass on.** The one exception is `git worktree remove` without its settings entry (above).
- **Processes:** the sandbox hides them from the script, so it names a `pgrep` call. Run it as printed, with no quotes, pipe or `&&`, and with no other command beside it.
  - It finds something: stop what you started yourself with TaskStop. Tell the owner about the rest, each with its `kill <pid>`. Leave out the shell lines (`/bin/zsh -c ...`) that only wrap a command.
  - Exit code 1: nothing runs. Say nothing.
  - Exit code 3: the owner's settings lack `pgrep -fl .claude/worktrees/*` under `sandbox.excludedCommands`. One short line at most, and no command for the owner to run.
- `Left` and `Note:` lines are what it cannot tie to the issue or could not check. Pass those on. Never delete such an item yourself, and never run a Docker or simulator prune.
- An iOS build lands in `apps/native/ios/build/DerivedData` (`app.config.ts`). A checkout generated before that still builds into Xcode's own folder, which the sandbox hides until the owner allows it under `sandbox.filesystem`.

## Hand-back

Report a short table of the runs, screenshots of anything that looked wrong, and what you did not check and why.

| Axis     | Platform | Result |
| -------- | -------- | ------ |
| baseline | iOS      | pass   |
| dark     | Android  | pass   |

The screen-reader pass belongs in the table, as a run of yours.
