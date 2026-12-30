# Proposal

## Why

In the native photo viewer a pinch is often taken for a swipe: the next photo peeks in and nothing zooms (#1883). Seen on the iPhone simulator: two fingers that drift sideways first move the list, and the pinch never starts.

The list stops only once the pinch counts and React has rendered. A pinch counts only after the fingers have moved apart, so the list is faster. On iOS and Android a list that scrolls also ends the pinch.

## What Changes

- The list stops as soon as a second finger is on a photo or video, without a render, and goes back to that page if the first finger had pulled the next one in.
- It scrolls again once the fingers on the photo are up, also after two fingers that never became a pinch.
- A second finger ends the drag that closes the viewer, and zooms.

Options checked in the installed `react-native-gesture-handler` 3.5 and `react-native-reanimated` 4.8:

- **The list waits for the pinch to fail** (`block`, `requireToFail`): one finger could then not page, because a pinch fails only when the finger lifts.
- **The pinch takes over from the list** (`yieldsToContinuousGestures`): works on Android only, and only once the pinch counts.
- **Chosen:** `simultaneousWith` keeps the pinch alive beside the list, and an animated `scrollEnabled` plus `scrollTo` stop the list on the UI thread. The list becomes Reanimated's own, with `useNativeGesture` around it, because the gesture handler's list takes no animated props.

Effort small, no deviation: the systems' own photo viewers do the same.

## Capabilities

### Modified Capabilities

- `media/viewer`: what two fingers do in the native viewer.

## Similar cases

- Every way into the viewer (profile, route, place, feed) opens the same list.
- The topo page uses the same zoom without a list around it, and steps through topos with buttons. Checked, not changed.
- The grade chart, the photo strips and the maps do not zoom inside a list.

## Non-goals

- Opening from the thumbnail and shrinking while dragged (#1489).
- Any other change to the viewer, and the web app.

## Impact

`PageList`, `MediaPage` and `ZoomView` in `apps/native/src/media/viewer/`. JavaScript only: no new build, route, table or text.
