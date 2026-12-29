# Design

Paths are under `apps/native/src/map/place/`.

## Context

- `history.ts` holds the visits, newest last. `back` always drops the newest.
- `PlaceStack.tsx` (iOS) draws each visit as a screen of react-native-screens. The system pops a screen by itself on a swipe
  and reports it afterwards with `onDismissed`. Every screen hands that to the same `onBack`, without saying which one it is.
- The fault needs a swipe that starts about 0.1 to 0.25 s after the tap on a marker. A swipe that starts first ends well
  today.
- While a pop runs, react-native-screens holds every change of the stack back until the pop has ended. A place opened in that
  time is in the history already, but its page is not on the screen yet. The report of the pop then drops it.
- `PlaceStack.android.tsx` shows the newest visit on one page that stays, and goes back by the system's back key. No page can
  be dismissed there.
- Reads and writes: none. No schema change.

## Decisions

### `back` takes the visit that went

`back(history, id)` drops the visit with that `id`. Without an `id` it drops the newest, as today, for Android's back key and
VoiceOver's escape.

- The newest visit went: as today, with the camera of the place below.
- A visit below the newest went: only that one is dropped. `move` is kept as it is, because the place in front does not change: a camera
  move it asked for may still be waiting.
- A visit that is not in the history any more: nothing happens.

`PlaceStack.tsx` passes the visit's `id`. `PlacePage.tsx` calls `back` without arguments, or the event of the escape gesture
would arrive as the `id`.

### The place opened in the meantime stays

#1822 proposes to drop the visits above the dismissed one too. They stay instead, for three reasons:

- The person tapped that place, and the swipe took away the page they saw.
- React Navigation does the same: its stack router drops the dismissed route alone and keeps the routes above it.
- The system pushes the new page as soon as the pop has ended. Dropping it would show it for a moment and take it away again,
  which is half of the fault.

**Deviation from the guidelines and Expo UI:** none. Effort: small.

## State changes a person can see

| Change                             | Motion                                                         |
| ---------------------------------- | -------------------------------------------------------------- |
| The swiped page leaves             | The system's own swipe, unchanged                              |
| The place opened meanwhile appears | The system's own push, unchanged. It no longer goes away again |

## Risks

- A place can stand twice in a row in the history: from X to A, then X's marker during the swipe. Back then shows X once more.
  It needs the race and the same place, and costs one swipe. Not handled.
