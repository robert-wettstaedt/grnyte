# Review

Status: clean (2026-12-23)

- Round 1: snapshot `18777622c`, reader and grounding. 3 blockers, 5 majors, not clean.
- Round 2: snapshot `3ef5235c4`, reader and grounding. 1 major reopened, 1 new, not clean.
- Round 3: snapshot `9915b2b84`, reader and grounding. Clean, 3 apply notes. All earlier rows confirmed.

## Paraphrases, round 1

**What this proposes.** The native app takes on `@expo/ui` 58.2.0 so that Android draws its toast as Material's snackbar and its confirm step as Material's `AlertDialog`, while iOS keeps its own toast card (now swipeable), keeps the system alert for a one-action question, and opens a two-action choice at the control that asked. Only one toast shows at a time: a new one replaces the old, except that an error yields only to another error and holds at most one waiting toast behind it. Confirm requests that need a component go through a small store read by a `ConfirmHost` mounted beside `ToastHost`. Toasts and the pill move with the shared spring, and a confirmed destructive action gives a light vibration once #1325 has landed. The public calls keep their arguments and answers.

**How the existing system works.** `createToaster` in `toast/toast.ts` owns which toasts are visible and for how long, up to `MAX_VISIBLE` with a sorted queue, and tells each toast's `onClose` whether its action ran. `ToastHost` draws a React Native card on both platforms, inside an overlay window on iOS, above the tab bar, sheet and keyboard, and `Slide` moves it with a fixed 220 ms timing. `confirm(...)` is a promise-returning function on React Native's `Alert`, with `ActionSheetIOS` for two actions on iOS. `surface.tsx` is a platform pair that the refusal notice also draws on, and `motion/useSpring.ts` already holds a spring that jumps with reduced motion.

## Paraphrases, round 2

**What this proposes.** The native app adds `@expo/ui` 58.2.0. Android then draws its toast as Material's snackbar and every confirm step as Material's `AlertDialog`. iOS keeps its own toast, now swipeable, keeps `Alert` for one action, and opens a choice of two at the control that asked. One toast shows at a time and a new one replaces it, except that an error yields only to another error, with one later toast waiting behind it. All confirm requests are settled once through a store read by a `ConfirmHost`. The iOS toast and the pill move with the shared spring, and a confirmed destructive action vibrates lightly once #1325 is on `develop`.

**How the existing system works.** `createToaster` owns which toasts show and for how long, up to three with a sorted queue, and tells each `onClose` whether its action ran. `ToastHost` draws them above the tab bar, sheets and keyboard, and `Slide` moves them in a fixed 220 ms. `confirm(…)` answers a promise from React Native's `Alert`, or from `ActionSheetIOS` for two actions on iOS. The specs for offline deletes assume several Undo toasts open at once, which stays true on the web. The refusal notice (#1429) and leaving a form (#1269) are callers that are not on `develop` yet.

## Claims checked, round 1

Contradicted: the refusal notice uses `toast/surface` (only on #1429, #P2), and leaving a form calls `Alert` itself (#P7). Held, by source: removing a snackbar's host ends it and answers `dismissed`; the call is refused before the first drawing and ready at `onLayoutContent`, which fires for an empty host once; Compose announces a snackbar; `AlertDialog` wraps three buttons and colours one; a natively driven value can be set by a finger; every other claim about `toast.ts`, `confirm`, `Slide`, `useSpring` and the hosts.

## Findings

| #    | raised by         | file:line                | severity   | claim                                                         | status     | reason/evidence                                                                    |
| ---- | ----------------- | ------------------------ | ---------- | ------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------- |
| #P1  | reader            | proposal.md:24           | blocker    | Specs for offline deletes assume several open Undo toasts     | fixed      | New capability `interface/native-toasts` narrows them for the native app           |
| #P2  | reader            | design.md:32             | blocker    | The refusal notice does not use `toast/surface` on develop    | fixed      | Names #1429 and what happens in either order                                       |
| #P3  | reader            | design.md:7              | major      | An Undo can be replaced, also while it waits unseen           | fixed      | Reopened in round 2: a waiting Undo could still go unseen. Now an Undo never waits |
| #P4  | reader            | design.md:47             | major      | A late press on the iOS alert still answers after signing out | fixed      | Every request goes through the store                                               |
| #P5  | reader, grounding | tasks.md:25              | major      | `swipe.ts` is the 8th module in `ui/toast/`                   | fixed      | Moved to `ui/motion/`                                                              |
| #P6  | reader            | tasks.md:11              | major      | No Android Release build after adding a native module         | fixed      | Task 7.2 and `app.config.ts` in the paths                                          |
| #P7  | grounding         | proposal.md:30           | blocker    | Leaving a form (#1269) uses `confirm`, not `Alert`            | fixed      | Named as a caller, with a check in 5.4                                             |
| #P8  | reader, grounding | tasks.md:40              | major      | The device checks of the hosts come before they are mounted   | fixed      | The first host task mounts it and extends the story                                |
| #P9  | reader, grounding | tasks.md:27              | apply-note | `springTo` takes no speed                                     | fixed      | Task 3.1                                                                           |
| #P10 | reader            | design.md:62             | apply-note | "Both toasts" contradicts Android without `Slide`             | fixed      | Reworded                                                                           |
| #P11 | reader            | tasks.md:43              | apply-note | The dialog's closing could be heard before the press          | fixed      | Design 3 and the test in 5.1                                                       |
| #P12 | reader            | tasks.md:11              | apply-note | `npm ls` leaves out packages that must be single              | fixed      | Task 1.1                                                                           |
| #P13 | reader            | proposal.md:27           | apply-note | `useMaterialColors` waits for the same package                | fixed      | Non-goal, open in `native-theme-material-hook`                                     |
| #P14 | reader            | design.md:49             | apply-note | `ToastOverlay` exists already                                 | fixed      | Named                                                                              |
| #P15 | grounding         | design.md:22             | apply-note | A `Host` that stays does not report an empty size twice       | fixed      | One `Host` per toast                                                               |
| #P16 | grounding         | design.md:45             | apply-note | Material draws the confirm slot first, from the right         | fixed      | Slot order in design 3                                                             |
| #P17 | grounding         | tasks.md:23              | apply-note | The spring rests after about 1.2 s                            | fixed      | Rest thresholds in 3.1                                                             |
| #P18 | grounding         | design.md:62             | apply-note | #1429's notice also uses `Slide`                              | fixed      | Named                                                                              |
| #P19 | grounding         | tasks.md:49              | apply-note | #1325's module has no tap for this                            | fixed      | Own export, path added                                                             |
| #P20 | grounding         | tasks.md:32              | apply-note | The `shortcut:` comment in `surface.android.tsx` goes stale   | fixed      | Task 4.1                                                                           |
| #P21 | grounding         | native-toasts/spec.md:33 | major      | A refused queued Undo belongs to the notice, not a toast      | fixed      | The requirement separates the two                                                  |
| #P22 | grounding         | design.md:71             | apply-note | A rest threshold in `useSpring` would cut an opacity short    | fixed      | Only `Slide` passes one                                                            |
| #P23 | reader, grounding | proposal.md:31           | apply-note | A form could not be left on iOS either                        | fixed      | Reworded                                                                           |
| #P24 | reader            | tasks.md:44              | apply-note | `ConfirmHost` needs a story of its own                        | fixed      | Task 5.2                                                                           |
| #P25 | reader            | native-toasts/spec.md:33 | apply-note | The pending exception is not named as one                     | fixed      | Named                                                                              |
| #P26 | reader            | design.md:61             | apply-note | An open `Alert` cannot be closed for a second request         | fixed      | Accepted in design 3                                                               |
| #P27 | reader            | design.md:46             | apply-note | Which overlay the host is in                                  | fixed      | One of its own                                                                     |
| #P28 | reader            | design.md:13             | apply-note | Is a dropped waiting toast told?                              | apply-note | tasks.md 2.1                                                                       |
| #P29 | grounding         | design.md:73             | apply-note | React Native has two rest thresholds                          | apply-note | tasks.md 3.1                                                                       |
| #P30 | grounding         | design.md:63             | apply-note | An open alert stays above a choice                            | apply-note | tasks.md 5.2                                                                       |
