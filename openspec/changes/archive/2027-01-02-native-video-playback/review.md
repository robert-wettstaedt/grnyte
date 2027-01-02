# Plan review

Status: clean (2027-01-01). Round 2 had no finding above an apply note. Subtraction and the tests each group writes first are named in `tasks.md`.

## Rounds

- Round 1: snapshot `b279b6331e8bfa17b129601dfdc0141d82d98c0a`, reader and grounding. 2 blockers, 5 majors, 8 apply notes.

- Round 2: snapshot `1c9a7fcf1ed7ea9d5ca72fabd5ada6b0ec4c871a`, a new reader and grounding. Every `fixed` row confirmed, no blocker, no major, 11 apply notes and 3 nits.

### Round 1, reader's paraphrases

**What this proposes.** The native app's media viewer today shows only a video's poster. This change plays the video on screen with `expo-video` from its HLS playlist, over the poster, and gives only the page on screen a player. Two rows of grnyte's own controls lie above the paged list: a system slider between both times, then play or pause, single steps while paused, mute and a speed menu. A plain TypeScript rule ported from the PWA decides when they show, and Repeat, a delayed spinner and an "unavailable" notice for a failed stream complete it. Hiding the system bars and the orientation rules are left to a follow-up issue.

**How the existing system works, per this plan.** `MediaViewer` holds a plain `controls` boolean that a tap toggles. It draws `PageList`, whose `MediaPage`s put a photo, poster or notice inside a `ZoomView` that handles zoom, pan, drag to close and taps. A tap is reported only after a double tap has failed. The bar and the source capsule fade through `BarFade` and `Capsule`, and `useMedia().video()` supplies an address with the `Referer` header. The PWA's `MediaStage.svelte` and `chrome.svelte.ts` are the behavioural model, and `add-native-app` decision 6 already rules out the system's controls and an embedded player.

Both match the intent.

### Round 2, reader's paraphrases

**What this proposes.** The native media viewer, which today shows only a video's poster, will play the video on screen with `expo-video` from its HLS playlist. One player per video is held by the viewer (`VideoSession`), and the page on screen draws only its picture (`VideoFrame`), so turning the phone keeps position, speed and play state. grnyte's own controls lie above the paged list: a system slider between both times, then play or pause, single steps while paused, mute and a system speed menu, plus Repeat and a delayed spinner. A plain TypeScript rule ported from the PWA decides when they show, with app-only exceptions for the double tap window, screen readers and the iOS menu. A failed stream shows an unavailable notice and loads again when the connection or session returns; hiding the system bars is left to #2006.

**How the existing system works, per this plan.** `MediaViewer` holds a `controls` boolean that a tap toggles, and draws `PageList`, which is keyed by window size and file ids, so a turn or a synced file mounts every page again. Each `MediaPage` puts a photo, poster or notice in a `ZoomView`, which reports a tap only once a double tap has failed. The bar and the source capsule fade through `BarFade` and `Capsule`. `useMedia()` supplies the stream address with its `Referer` header, and an `attempt` value that changes with the connection or token so that failed images are tried again. The PWA's `MediaStage.svelte` and `chrome.svelte.ts` are the behavioural model.

Both match the intent.

## Claims about existing code (grounding, round 1)

Every claim held except two: "`Slider` of `@expo/ui` tells no start or end of a drag" (contradicted: only the `community` wrapper drops them, #P2) and "the menu's open state can hold the controls" (contradicted on iOS, #P1). Not checked by the reviewer: that Expo UI buttons cannot fade (#P5), and that a seek bar inside a page would also page the list.

## Findings

`#n | raised by | file:line | severity | claim | status | reason/evidence`

- #P1 | reader, grounding | design.md:26,60 | blocker | `MenuView` tells no open or close on iOS, so the `menu` hold cannot be built there | fixed | `@expo/ui/src/community/menu/types.tsx:149-166` confirms it. The hold is Android's; for iOS the spec now says what happens (press and choice restart the wait, the menu stays usable), and it is a question to the user.
- #P2 | reader, grounding | design.md:159 | blocker | The platform sliders do tell start and end of a drag | fixed | `swift-ui/Slider` has `onEditingChanged`, Compose's has `onValueChangeFinished`. The seek bar is a platform pair on them; the touch wrapper and its fallback are gone.
- #P3 | reader, grounding | design.md:35-37 | major | `PageList` is keyed by size and files, so a turn remounts the page and restarts a player held there | fixed | `MediaViewer.tsx:59`. The viewer holds the player (`VideoSession`), the page only its view. New requirement and a turn in 6.2.
- #P4 | reader, grounding | design.md:136,68 | major | Revealing after the double tap window and never hiding with a screen reader differ from main spec SHALLs without a delta | fixed | Both are requirements of the delta now.
- #P5 | reader | design.md:27 | major | The reason against Expo UI buttons also hits the slider and the menu | fixed | Holds partly: the reason was wrong. Buttons keep the viewer's own look beside the close button. Task 4.1 tries a hosted slider inside the fade first, with a way out.
- #P6 | reader, grounding | design.md:18 | major | No task creates the follow-up issue | fixed | It exists: #2006, named in the plan. Task 5.1 splits box 6.3 of `add-native-app`.
- #P7 | reader | design.md:82 | major | A failed stream has no way back | fixed | Loaded again when `attempt` changes while it failed; scenario added.
- #P8 | grounding | tasks.md | major | Tasks mark no create or modify, several lack a check, 4.1 and 4.3 are several edits, no copy task, the sweep is not last | fixed | Tasks rewritten.
- #P9 | reader, grounding | tasks.md:20 | apply-note | `VideoFrame` is imported from another folder and needs a story | apply-note | In task 3.2.
- #P10 | reader | tasks.md:20 | apply-note | The play icon of a missing poster would sit under the spinner | apply-note | Under task 3.2.
- #P11 | reader | tasks.md:26-28 | apply-note | No task has a press on a control reveal | apply-note | In task 4.6 and decision 3.
- #P12 | reader, grounding | design.md:46-47 | apply-note | Exact seeking is the default | fixed | Setting dropped.
- #P13 | grounding | design.md:81 | apply-note | Android keeps playing after a seek back from the end | apply-note | Under task 2.3.
- #P14 | grounding | tasks.md:16 | apply-note | Setting the rate on iOS may start a paused player | apply-note | Under task 2.3.
- #P15 | grounding | tasks.md:35 | apply-note | "Three added scenarios" were four | fixed | 6.3 says every scenario.
- #P16 | grounding | tasks.md:26 | apply-note | Android's `MenuView` trigger must not take the press | apply-note | Under task 4.3.
- #P17 | reader, grounding | tasks.md 3.1 | apply-note | `VideoSession` is imported from another folder and needs a story | apply-note | Under task 3.1.
- #P18 | reader | design.md decision 4 | apply-note | An error that arrives after the connection came back is never tried again | apply-note | Under task 3.1: the rule compares with the attempt the try started as.
- #P19 | reader | design.md decision 1 | apply-note | The viewer can hand on a released player after paging | apply-note | Under task 3.1.
- #P20 | reader | design.md decision 1 | apply-note | A turn can flash the poster; an ended video on Android may get no frame | apply-note | Under task 6.2.
- #P21 | reader, grounding | tasks.md 4.3 | apply-note | On iOS `MenuView` has no callback for the press | apply-note | Under tasks 4.1 and 4.3: a touch handler around the menu, tried first.
- #P22 | reader, grounding | tasks.md 4.1 | apply-note | The trial covers the slider only, not the menu button | apply-note | Under task 4.1.
- #P23 | reader, grounding | spec delta | apply-note | Two scenarios of the main spec cannot pass in the app as written | apply-note | Under task 6.2: this change's requirements stand in their place.
- #P24 | reader, grounding | tasks.md 3.3, 3.4 | nit | 3.3 used the message 3.4 adds | fixed | Swapped.
- #P25 | reader, grounding | design.md options table | nit | The universal slider's reason stood in the Speed row | fixed | Moved.
- #P26 | reader | spec delta | nit | The turn requirement overlaps the one in `add-native-app`'s delta | nit | Left: #2006 verifies that one, and this one adds speed and play state.
