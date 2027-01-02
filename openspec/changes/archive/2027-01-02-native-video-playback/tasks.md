# Tasks

Work in the worktree. No database, no migration. "Seen red" means: make the named production edit, run the test,
watch it fail, revert, and grep that the edit applied. There is no component test runner: rules are tested in Node,
components in Storybook and on devices. Paths are under `apps/native/src/media/` unless they start elsewhere.
"Checks" means `npm run check -w @grnyte/native` and eslint over the touched files.

## Test seams

Tests enter only through these. One test, then the code that passes it, then the next: never all tests first.
Expected values are literals (`clock(75)` is `1:15`), never computed the way the code does.

1. `controls.ts` through what it exports (`tap`, `reveal`, `reset`, `setPlaying`, a hold), with fake timers. Catches a wrong rule. Misses the binding to React and to the screen reader setting, which the stories and devices show.
2. `playback.ts`, pure functions with literal values. Catches the step, the clock, the end, waiting and when a failed stream is tried again. Misses what the player really reports, which the devices show.
3. `sound.ts` through its two functions.

## Subtract first

- `MediaViewer`'s own `controls` state and toggle go in 1.2, before anything is built on them.
- The rule is the PWA's without what the app has no use for: no wait before hiding and no guard after a zoom (the gesture tells a tap only once it cannot be a double tap), no mouse, no keyboard focus.
- The play icon under a video without a poster goes while a player is there (3.2).
- `expo-video` leaves the ignore list in `.fallowrc.jsonc` (3.5).

## 1. When the controls show

- [x] 1.1 Create `viewer/controls/controls.ts` with `controls.test.ts`, written first: modes `timed`, `manual`, `pinned`; `tap` toggles and does nothing while pinned or held; the 3 s wait runs only in `timed` while playing without a hold, and `reveal` restarts it; `reset` shows; a released hold restarts the wait; `keep` (a screen reader) never hides. Fake timers. Seen red by letting the wait run while paused.
- [x] 1.2 Create `viewer/controls/useControls.ts`, which binds the rule to React and keeps the controls while a screen reader is on. Modify `viewer/MediaViewer.tsx` to use it in place of its own `controls` state and toggle (removed). Verify: checks, and the `MediaViewer` stories still toggle the bar on a tap.

## 2. Playback state

- [x] 2.1 Create `viewer/video/playback.ts` with `playback.test.ts`, written first: the six speeds, `stepTo` (1/30 s, clamped at 0 and the length), `clock` (`m:ss`, `0:00` for a value that is not finite), `atEnd`, `waiting`. Seen red by dropping the clamp at 0.
- [x] 2.2 Create `viewer/video/sound.ts` with `sound.test.ts`: off at first, and a choice holds for later reads.
- [x] 2.3 Create `viewer/video/usePlayback.ts`: the player's events as state (`timeUpdateEventInterval` 0.1 s), and the actions (toggle, step, seek, mute, speed, repeat). Verify: checks; driven in 6.2.
  - Apply note: pause the player on `playToEnd`, or Android resumes after a seek back from the end.
  - Apply note: on iOS setting `playbackRate` on a paused player may start it. Check on the device, and keep a paused video paused.

## 3. The player and its view

- [x] 3.1 Create `viewer/video/VideoSession.tsx`: the player from the playlist with the `Referer` header, muted by `sound.ts`, playing at once, loaded again when `attempt` changes while it failed. It tells the viewer its player and state. Modify `viewer/MediaViewer.tsx` to mount it, keyed by the file, for a video on screen that can play. Verify: checks; driven in 6.2.
  - Apply note: `viewer/MediaViewer.tsx` imports it from another folder, so it needs `VideoSession.stories.tsx` (a player without a stream), or `src/stories.test.ts` fails.
  - Apply note: an error can arrive after the connection came back, and `attempt` does not change again. Compare with the attempt the try started as, as `image/MediaImage.tsx` does, as a rule in `playback.ts` with a Node test.
  - Apply note: paging releases the player. The viewer passes a player on only while its file is the one on screen, and the session clears it when it unmounts.
- [x] 3.2 Create `viewer/video/VideoFrame.tsx` with `VideoFrame.stories.tsx` (a player without a stream over a poster): the player's view, `nativeControls` off, texture view on Android, over the poster until the first frame. Modify `viewer/PageList.tsx` and `viewer/page/MediaPage.tsx` to pass the player to the page of its file. Verify: checks, `npx vitest run src/stories.test.ts` from `apps/native`.
  - Apply note: while a player is there, pass the poster no play icon for a missing poster: the stage stays black under the spinner.
- [x] 3.3 Copy: add `media_playFailedHint` to `packages/shared/messages/en.json` and `de.json`, sorted, with a real translation in each. Verify: `npm run generate:paraglide -w @grnyte/native` and checks.
- [x] 3.4 A status of `error` shows the unavailable notice with the new hint, read out like the other notices, and pins the controls. Modify `viewer/page/MediaPage.tsx`. Verify: driven in 6.3.
- [x] 3.5 Remove `expo-video` from `ignoreDependencies` in `.fallowrc.jsonc`. Verify: `npm run lint:unused`.

## 4. The controls

- [x] 4.1 Trial, before the rest of this group: a hosted Expo UI slider inside `BarFade` fades with it and takes no touch while hidden, on the iPhone simulator and the Android phone. Write the result under this task. If it fails, the seek row is drawn only while the controls show.
  - Result: on both systems the slider and the speed button fade with `BarFade` and take no touch while hidden, so the seek row stays mounted. On iOS the speed menu is Expo UI's SwiftUI `Menu` (the community `MenuView` gave its trigger no name for VoiceOver). Round 1 of the review showed that no touch on it reaches a handler around it: on iOS only the choice restarts the 3 s, and the open menu stays when the controls hide.
  - Apply note: try the speed button in the same trial. It is a hosted view too, inside glass on iOS: it has to fade and take no touch while hidden, and on iOS a touch handler on a view around the menu has to tell the press, because `MenuView` has no callback for it there.
- [x] 4.2 Create `viewer/video/overlay/SeekBar.tsx` (SwiftUI `Slider`, `onEditingChanged`) and `SeekBar.android.tsx` (Compose `Slider`, the first change starts the hold, `onValueChangeFinished` ends it), with the same props: both times, the value, seek, hold. Verify: checks; the `Transport` stories.
- [x] 4.3 Create `viewer/video/overlay/SpeedMenu.tsx` (Expo UI `MenuView`, a mark on the current speed, open and close told on Android). Verify: the `Transport` stories on both systems: the menu opens from the button.
  - Apply note: on Android `MenuView` opens from its own pressable around the children, so the trigger inside must not take the press.
  - Apply note: on iOS no press on the button reaches the app (see 4.1), so only the choice restarts the 3 s. Check it in 6.3.
- [x] 4.4 Create `viewer/video/overlay/ToolButton.tsx` (an icon button as the viewer's close button) and `viewer/video/overlay/Transport.tsx` (the two rows above the safe area, steps only while paused) with `Transport.stories.tsx`, a story per state: playing, paused, muted, another speed, at the end. Verify: checks, `npx vitest run src/stories.test.ts`, the stories on both systems.
- [x] 4.5 Create `viewer/video/overlay/Repeat.tsx` and `viewer/video/overlay/Waiting.tsx` (spinner after 250 ms), each with a story. Verify: as 4.4.
- [x] 4.6 Modify `viewer/video/VideoSession.tsx` to draw `Transport`, `Repeat` and `Waiting`, with every press on a control revealing the controls. Verify: driven in 6.2.
- [x] 4.7 Modify `viewer/MediaViewer.tsx`: the controls' mode per page (video, photo, notice), whether it plays, a reveal at the end and on paging. Modify `viewer/bar/SourcePreview.tsx` to take the room above the two rows. Verify: the `MediaViewer` stories; driven in 6.2.
- [x] 4.8 Every state change in design.md's motion table moves as listed, with reduced motion too. Verify: the recording of 6.4.
  - Result: recorded on the iPhone simulator and the Android phone, with and without reduced motion: the controls fade in place in about 0.2 s, nothing moves. On iOS the glass appears a few frames before its label.

## 5. Records

- [x] 5.1 Modify `openspec/changes/add-native-app/tasks.md`: box 6.3 names the video controls only, and a new box names #2006 for the system bars.
- [x] 5.2 Add what the research found to `.agents/skills/ux-research/findings.md`.

## 6. Verify

- [x] 6.1 First look: screenshots of a playing and a paused video on the iPhone simulator and the Android phone, posted to the user with the differences from the PWA, before the code review.
- [x] 6.2 Every `media/video-controls` scenario that applies to touch, driven on the iPhone simulator and the Android phone: taps and double tap, the 3 s wait and a slow start, pause, scrubbing longer than 3 s, the open menu, paging, a photo, a preparing and an unavailable video, speed and its reset on paging, steps and the step at 0:00, the end with Repeat, dragging to the end and back, sound across videos, the spinner, the poster, the safe areas in portrait and landscape, and a turn in the middle of a paused and of a playing video. Light and dark, en and de.
  - Result: driven in Storybook on both devices over four review rounds. Faults that stay are in #2046, #2047 and #2049; the signed-in app is in #2063.
  - Apply note: two scenarios of the main spec hold in the app as this change's spec says instead: "the controls appear immediately" (they appear after the double tap window) and the controls staying while the speed picker is open (Android only).
  - Apply note: watch the turn for the poster flashing in place of the frame, and turn an ended video on Android too: a new view may get no frame once the stream has ended.
- [x] 6.3 Every scenario of this change's spec, a failed stream and its way back among them (the device offline, then online).
  - Result: driven except the way back after going offline and a failure while zoomed, which are in #2063. On iOS the press on the speed button cannot restart the 3 s; the spec was changed to say so.
- [x] 6.4 Motion in a recording on both devices, with reduced motion too. Screen readers: VoiceOver and TalkBack reach and name every control, and the controls stay.
  - Result: recordings on both devices. VoiceOver and TalkBack reach the controls and they stay; TalkBack does not name the seek bar and the VoiceOver order are in #2049, the adjust of the seek bar in #2063.
- [x] 6.5 An Android Release build plays a video (the shrunk build keeps what `expo-video` needs).
- [x] 6.6 `/grnyte-verify-native` in full, its "Errors and warnings" included.
  - Result: phone matrix (dark, German, text sizes, landscape) and logs on both devices. Tablet, foldable and Release starts are in #2063.
- [x] 6.7 The sweep over the touched paths, last: prettier, eslint, the matching tests, `npm run check -w @grnyte/native`, `npm run lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [x] D1 The speed button has no name for VoiceOver: the system's menu button drops the label of the view around it
- [x] D2 A real video of the app's own host plays on the Android phone, in the viewer's story: the shell got the video host name. The account signed in on the phone sees none of the stack's videos, so the signed-in app itself was not the stage.
- [x] D3 On Android a press on a control also reached the page behind it and hid the controls: gestures pass a view without a ground. The transport and each button have one now.
- [x] D4 The step buttons faded while a step loaded. They now stay once the video's length is known.
- [ ] [later] #2047 A page pulled halfway and back restarts its video
- [ ] [later] #2046 A paused video dragged to its very end keeps an older picture on iOS
- [ ] [later] #2049 Small faults of the controls the review left
- [ ] [later] #2063 Checks still to drive: the signed-in app, the way back from a failed stream, tablet and foldable
