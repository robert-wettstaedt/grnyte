# Design

## Context

The native viewer (`apps/native/src/media/viewer/`) pages through photos and videos, zooms, closes on a drag and
toggles its bar on a tap. A video page draws the poster only. `expo-video` is installed (#1991) and not imported yet.
`add-native-app` decision 6 settles the frame: `expo-video` from the HLS playlist with the `Referer` header,
`nativeControls` off, an overlay built to `media/video-controls`, and no embedded player.

The PWA's viewer is the model: `MediaStage.svelte` (the player and its controls) and `chrome.svelte.ts` (when the
controls show).

## Goals / Non-Goals

Goals: every `media/video-controls` requirement that applies to touch, on iPhone and Android, with the system's own
parts for the seek bar, the menu and the buttons. Three requirements hold in another way in the app, and this change's
spec says how: when a tap answers, what a screen reader changes, and the open speed menu on iOS.

Non-goals: see the proposal. The system bars (task A8.4 of #1295) are #2006.

## Options checked before building by hand

| Need         | Taken                                                                                                                               | Checked and left                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Player       | `expo-video` `useVideoPlayer` and `VideoView` with `nativeControls` off                                                             | The system's controls (`nativeControls`): no 0.25x, no single steps, no Repeat, their own hide rule (decision 6)                                     |
| Seek bar     | The platform sliders of `@expo/ui`, as a pair: SwiftUI `Slider` (`onEditingChanged`) and Compose `Slider` (`onValueChangeFinished`) | A bar drawn with Reanimated: large effort, and a look of its own. The universal `Slider` of `@expo/ui/community`: it tells no start or end of a drag |
| Speed        | `MenuView` of `@expo/ui`: the system's menu out of the button                                                                       | The app's `Sheet` as in the PWA: heavier than both systems ask for six short choices.                                                                |
| Buttons      | The viewer's `PressableButton` in `Capsule` (glass on iOS)                                                                          | Expo UI buttons: another look than the close button beside them, which is the viewer's own                                                           |
| Waiting      | React Native's `ActivityIndicator`                                                                                                  | none needed                                                                                                                                          |
| Player state | `useEvent` of `expo` on the player's events                                                                                         | Polling the player                                                                                                                                   |

## Decisions

### 1. One player, held by the viewer

`MediaViewer` mounts `VideoSession` for the file on screen when it is a video that can play, keyed by the file. It
creates the player (`useVideoPlayer`), reads its state and draws the controls. The viewer passes the player down
through `PageList`, and the `MediaPage` of that file draws `VideoFrame`, the player's view. A neighbour page stays a
poster, so paging never runs two streams, and paging on releases the player, which also resets the speed to 1x.

The player is not the page's: `PageList` is keyed by the window's size and the files, so a turned phone or a file that
syncs in mounts every page again. The view comes back on the same player, and the position, the speed, whether it
plays and whether the controls show all stay.

`VideoFrame` lies over the poster inside the page's `ZoomView`, so a video zooms and pans like a photo. The poster
shows until `onFirstFrameRender`. On Android the view is a `textureView`, which follows the zoom's transform.

The source comes from `useMedia().video(guid, 'playlist.m3u8')`: the address and the `Referer` header, as the poster
gets its own.

The player starts muted unless sound was switched on since the app started (`video/sound.ts`, a module value), plays
at once and keeps `audioMixingMode` at `auto` (a muted video leaves other audio alone). `expo-video` seeks to the
exact time by default, which a step of 1/30 s needs.

### 2. The controls sit above the pages, not in them

`VideoSession` draws `Transport` (the two rows), `Repeat` and `Waiting` beside `SourcePreview`, over the list.
Inside a page the seek bar would be a child of the paged list, and a sideways drag on it would also page.

The bottom of the viewer, from the screen's edge up: the safe area, the row of buttons, the row with the seek bar,
then the source capsule where a video has one. `SourcePreview` takes the room above the controls as a prop.

### 3. When the controls show: one rule in plain TypeScript

`controls/controls.ts` is the PWA's rule without the DOM: a mode (`timed` for a video that can play, `manual` for a
photo, `pinned` for a notice), whether it plays, and a set of holds (`scrub`, `menu`). `useControls` binds it to React.
The `menu` hold is Android's: the system's menu on iOS tells neither that it opened nor that it closed, and no press
on its button reaches the app, so there the choice starts the 3 s again, and the menu stays open and usable if the
controls fade under it.

- `tap()` toggles, except while pinned or held. The PWA's 250 ms wait before hiding is already in the gesture: a tap
  is told only after the double tap has failed, so a double tap never toggles. Revealing waits for that window too:
  the gesture is the photo viewer's and stays as it is.
- Every press on a control reveals, which starts the 3 s again.
- `setPlaying(true)` starts the 3 s wait, and every `reveal()` starts it again. It never runs while paused, ended,
  waiting or held.
- `reset(mode)` on paging shows them again.
- The end of a video reveals them.
- With a screen reader on they never hide: a hidden control cannot be reached by focus on a phone, so this is how
  "hidden controls stay reachable" holds here.

The viewer's existing `controls` state and its plain toggle go: `useControls` replaces them (subtract).

### 4. The playback state

`video/usePlayback.ts` reads the player's events (`playingChange`, `statusChange`, `timeUpdate` every 0.1 s,
`playToEnd`, `sourceLoad`, `mutedChange`, `playbackRateChange`). The rules on top are pure and tested in Node
(`video/playback.ts`): the six speeds, the step and its clamp at 0:00 and the end, the time as `m:ss`, "at the end"
(ended, or paused within 0.1 s of the end, as in the PWA), and "waiting" (loading and not at the end).

- Repeat seeks to 0 and plays, keeping sound and speed.
- Seeking back from the end clears "ended" and stays paused.
- A status of `error` shows the unavailable notice with a hint of its own, and the controls are pinned. When
  `useMedia().attempt` changes while it is in that state (the connection or the token came back), the player loads
  the source again, as a failed image is tried again.
- While the seek bar is held, the bar shows the finger's value and the player seeks as it moves; the hold ends with
  the touch.

### 5. Copy

One new message, the hint under "Video unavailable" for a stream that failed: `media_playFailedHint`. Every other
label exists (`media_play`, `media_pause`, `media_mute`, `media_unmute`, `media_seek`, `media_speed`,
`media_stepBack`, `media_stepForward`, `media_repeat`, `media_loading`). The speed reads `0.5x`, formatted for the
language as in the PWA.

## Look

The playback controls lie over the lower edge of the video on the viewer's dark shade: a row with the time, the
system's slider and the length, and below it round glass buttons (iOS) or plain white icons with a ripple (Android):
play or pause and the two steps at the start, mute and the speed at the end.

- Effort: medium. Deviation: some. Apple asks for the system's player, and for a custom one to follow its behaviour
  and look. The custom player is decision 6; every part of it is the system's own (slider, menu, glass, spinner).
- Alternatives:
  - A, recommended and taken: as above.
  - B, the system's controls: effort small, deviation none. Ruled out by decision 6.
  - C, a thin drawn bar that grows under the finger, as in large video apps: effort large, deviation large.
- The user was away, so A is taken under "Look first": it stays within the guidelines and Expo UI. The first
  screenshots for iPhone and Android go to the user before the code review.

### Guidelines

| Page                                                                                                                     | What it says                                                                                                    | This design                                                                  |
| ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [Apple: Playing video](https://developer.apple.com/design/human-interface-guidelines/playing-video)                      | Use the system player; a custom one follows its behaviour and interface. Show video in its own shape.           | Differs: custom player (decision 6), built from system parts. Shape is kept. |
| [Apple: Going full screen](https://developer.apple.com/design/human-interface-guidelines/going-full-screen)              | Hide toolbars while content is the focus, bring them back with a tap, keep playback controls easy to reveal.    | Follows.                                                                     |
| [Apple: Sliders](https://developer.apple.com/design/human-interface-guidelines/sliders)                                  | Minimum at the leading side. No slider for the volume.                                                          | Follows: the slider seeks, sound is a mute button.                           |
| [Material 3: Sliders](https://m3.material.io/components/sliders/guidelines)                                              | Changes take effect at once while dragging. A value shown beside the slider needs no value label.               | Follows: the video seeks while dragging, the time stands beside the bar.     |
| [Android: Immersive content](https://developer.android.com/design/ui/mobile/guides/layout-and-content/immersive-content) | A tap during playback shows the controls and the system bars. Put a scrim under text and controls over content. | Follows for the controls and the scrim. The system bars are the follow-up.   |
| [Android: Media3 UI](https://developer.android.com/media/media3/ui/customization)                                        | A person can restart playback after it ended.                                                                   | Follows: Repeat.                                                             |
| [NN/g: Video usability](https://www.nngroup.com/articles/video-usability/)                                               | Start, stop, restart and mute have to be easy. Think about what comes after the end. Written for the web, 2014. | Follows.                                                                     |
| [WCAG 2.2: Target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)                            | 24 px at least, 44 px for the stronger level. A slider counts as one target.                                    | Follows: 44 pt on iOS, 48 dp on Android.                                     |

None of these names a time after which controls hide: the 3 s are the PWA's.

Other apps: the help pages of YouTube, Google Photos, Apple Photos and Instagram that opened say nothing on the layout
of their players on a phone (one page was for desktop keys, one was gone, two had no content). So no app counts as
evidence here. What speaks for the layout is the PWA, where the same two rows and rules are in daily use.

### Differences from the PWA

| Difference                                                              | State                            |
| ----------------------------------------------------------------------- | -------------------------------- |
| Speed opens the system's menu, not a sheet                              | on purpose, question to the user |
| A failed stream shows "Video unavailable", no embedded player           | on purpose (decision 6)          |
| Sound is remembered until the app is closed, not until a reload         | on purpose, question to the user |
| No keyboard shortcuts and no tooltips                                   | on purpose, question to the user |
| With a screen reader on, the controls never hide                        | on purpose, question to the user |
| Revealing waits for the double tap window too, as the photo viewer does | on purpose, question to the user |
| The bar shows the uploader and date at the top, not in a caption below  | as before this change            |
| The ascent's details and the route's name are not in the viewer         | as before this change            |
| The system bars stay while the controls are hidden                      | open: #2006                      |
| On iOS the controls can fade under the open speed menu                  | on purpose, question to the user |

## What changes on screen, and how it moves

| Change                                           | Motion                                                                         | Reduced motion       |
| ------------------------------------------------ | ------------------------------------------------------------------------------ | -------------------- |
| Controls show and hide (both rows, with the bar) | The viewer's fade, 200 ms (`BarFade`, glass by itself)                         | The same fade        |
| Play turns into pause and back                   | None: the glyph swaps under the finger, as the answer to the press             | None                 |
| The two step buttons come and go with pause      | The same fade, in place: nothing else moves, because they stand in free room   | The same fade        |
| Seek bar and time follow playback                | Continuous, the slider's own; numbers with fixed widths, so they do not jitter | The same             |
| Mute turns into unmute                           | None: glyph swap                                                               | None                 |
| The speed label changes                          | None: the menu closes by itself                                                | None                 |
| Repeat comes at the end and goes on a seek back  | Fades with the app's spring from 0.9 to full size (`src/ui/motion`)            | Fade only, no growth |
| The spinner comes after 250 ms of waiting        | The system's spinner, faded in                                                 | The same             |
| The first frame takes the poster's place         | None: a fade would show two pictures at once                                   | None                 |
| A failed stream becomes the notice               | None: a rare state, and the notice has no former shape to move from            | None                 |

## Risks / Trade-offs

- The shrunk Android Release build could drop what `expo-video` needs: checked by playing a video in that build.
- The slider and the menu button are hosted views inside the viewer's fade. A trial before the controls are built
  shows on both systems that a hosted slider fades with `BarFade` and takes no touch while hidden. If it does not,
  the seek row is drawn only while the controls show, and loses its fade.
- Compose's slider tells the end of a drag but not its start: the first change of the value starts the hold.
- On iOS the open speed menu cannot hold the controls (decision 3).
- A zoomed `VideoView` on Android needs the texture view: checked on the phone.
- Single steps of 1/30 s are approximate, as in the PWA.

## Migration Plan

None: no data, route or contract changes.

## Open Questions

None that block the build. The questions in "Differences from the PWA" go to the user with the first look.
