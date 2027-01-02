# Native video playback

## Why

The native viewer shows a video as its poster only: nothing plays. Climbers open a video to study the moves, so the
viewer needs playback with grnyte's own controls (speed, single steps, the hide rules), which the system player
does not offer.

## What Changes

- The viewer plays the video on screen with `expo-video` from the HLS playlist, with the `Referer` header, over its
  poster. Only the page on screen holds a player.
- Playback controls over the video, in two rows above the bottom safe area: the seek bar between both times, then
  play or pause, step back and forward while paused, mute and the speed menu.
- The controls follow `media/video-controls`: they hide 3 seconds after the last interaction while the video really
  plays, stay while it is paused, ended, scrubbed or a menu is open, and come back on paging. A photo keeps its plain
  toggle, and a video that is being prepared or unavailable keeps them shown.
- A spinner after 250 ms of waiting, Repeat in the middle at the end, and the unavailable notice for a stream that
  fails. No embedded player.
- Sound starts muted and a choice holds until the app is closed. A muted video leaves another app's audio playing.
- `expo-video` leaves `ignoreDependencies` in `.fallowrc.jsonc`.

## Non-goals

- Hiding the status bar, the Android navigation bar and the home indicator with the controls, and orientation rules
  of the viewer's route (task A8.4 of #1295): #2006. The app already turns with the phone on every screen, and a
  turn keeps the video where it is.
- Picking and uploading media (#1296, #1297).
- Keyboard shortcuts and tooltips of the PWA's viewer: the app's viewer is touch only.
- Picture in picture, AirPlay, playback in the background and lock screen controls.
- Any change to the PWA's viewer or to the shared show and hide rule it holds in `chrome.svelte.ts`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `media/video-controls`: adds what only the native app does: a failed stream shows the unavailable state and plays
  once the connection is back, speed is picked from the system's menu, sound is remembered until the app is closed, a
  tap answers once it cannot become a double tap, and the controls stay while a screen reader is on.

## Impact

- `apps/native/src/media/viewer/`: the viewer, its pages, a new `controls/` (when the controls show) and `video/`
  (the player, its state and the playback controls).
- `packages/shared/messages/`: one new message in `en.json` and `de.json`.
- `.fallowrc.jsonc`, `.agents/skills/ux-research/findings.md`, and the box of #2006 in
  `openspec/changes/add-native-app/tasks.md`.
- No route, table, mutator, remote function or synced column changes, so nothing is client-breaking. The app reads
  the video host only, as the poster already does.
- Android: the Release build is shrunk, so playback is checked there too.
