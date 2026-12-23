# Design

## 1. One toast at a time

`createToaster` in `toast/toast.ts` stays the one owner of what shows and for how long, on both platforms.

- A new toast replaces the one on screen. The replaced one closes as if by its close button: its `onClose` hears that
  nobody acted, or `true` when its action is already running.
- **An error is replaced only by another error or by a toast with an action.** It keeps its 8 s, or stays until it is
  closed. Any other toast waits behind it, one at most: a newer one drops the waiting one, whose `onClose` is told as
  above. Without this a "Saved" right after a failure hides the failure. A toast with an action never waits: a waiting
  Undo could be dropped before anyone saw it, and an Undo comes from something the person did after the error.
- Whatever replaces the toast on screen also drops the waiting one.
- **An Undo stays until it is used, closed or replaced by a newer Undo.** Agreed with the owner: with a screen reader, a
  short time runs out before the button is reached, and Android lengthens it only by a setting that TalkBack does not
  touch. A toast without an action covers the Undo and it comes back, because "Saved" would otherwise wait as long as
  the Undo stays, and an error would end it. Only a newer Undo makes the older deletion final.
- A `duration` on an Undo is for a server limit, such as the 30 s for a removed member. It runs on while covered.
- A toast whose action is running can be replaced or covered. The action still finishes, and its failure still makes a toast.
- `visible()` keeps answering a list, now of at most one, so `usePresence` can slide the old one out.

## 2. The Android toast is Material's snackbar

`SnackbarHost` from `@expo/ui/jetpack-compose` knows 4 s, 10 s or no limit, queues what it gets, and has no call that
closes it. So it only draws, and the toaster keeps the time:

- Each toast gets a `Host` and a `SnackbarHost` of its own, inside `ToastCard.android.tsx`, which is keyed by the
  toast's id, with `duration: 'indefinite'`. Removing them ends the snackbar. A `Host` that stayed would not report
  its empty size a second time. That gives an error its 8 s and an Undo as long as its caller wants, and makes replacing work.
- `showSnackbar` is refused until Compose has drawn the host once. The `Host`'s `onLayoutContent` is the sign that it
  has, so the call waits for it, once per toast.
- `'actionPerformed'` runs `toaster.act(id)`, `'dismissed'` runs `toaster.dismiss(id)`. Removing the host answers
  `'dismissed'` too. The card ignores that once it is leaving, or covering an Undo would close it.
- Every snackbar has the close button, as every toast has now.
- Material's snackbar cannot show a running Undo: it goes at once, and a failed Undo makes a toast. This is accepted.
- Compose announces a snackbar itself, so Android does not call `useAnnounce`.
- The palette is seeded with the brand's violet, as the form fields do (#1269), not with the phone's wallpaper.
- The host keeps the place it has: above the tab bar, a sheet and the keyboard.

`ToastCard.tsx` stays the iOS card. `ToastCard.android.tsx` is the snackbar with the same props. The pair in
`toast/surface.tsx` stays for the refusal notice's card. Its Android half takes the snackbar's colours and text sizes
from Material, because the two can stand above each other.

`Slide` would move a snackbar that Material already fades in, so Android's host draws it without one. That difference
sits in the pair, not in `ToastHost`: the slide moves into `ToastCard.tsx`, and `ToastCard.android.tsx` reports itself
gone as soon as it leaves.

## 3. The confirm step

`confirm(…)` stays a function that answers a promise. What needs a component is drawn by a `ConfirmHost`, mounted once
beside `ToastHost`. On iOS it puts a choice into a `ToastOverlay` of its own, only while one is open. **Every** request goes through a small store
(`confirm/request.ts`), the iOS alert too: the store settles a request once, so a late press on an alert that is
still open after signing out answers nothing.

- **Android, every request:** `AlertDialog` with Cancel and the action as text buttons. A destructive one has the
  error colour. A second action stands between them, and Material wraps the buttons when they do not fit on one row.
  It draws the confirm slot first and from the right, so the dismiss slot holds the second action, then Cancel. Back and a tap outside
  answer `undefined`. It is state and not a call, so a request made in the background shows when the app is back.
- **iOS, one action:** `Alert`, as now.
- **iOS, leaving a form:** the request says `sheet: true` and is drawn as the choice below, at the bottom centre of the
  window: Apple asks for an action sheet for unsaved changes. Android draws it as any other question.
- **A message with only an OK** (`notify`), for the forms' errors: a second store, `notices`, drawn over the
  question, so that a failure never answers the question that is open.
- **iOS, two actions:** SwiftUI's `ConfirmationDialog`. It needs a view to open from, so the host puts an invisible one
  over the measured frame of `second.anchor`. That is inside the `ToastOverlay`, a `FullWindowOverlay`. Tried on iOS 26.5: from there
  it opens above a modal too, and from the root view it closes the modal instead. iOS shows no Cancel button in it, a
  tap outside is the Cancel. Its closing is reported apart from the pressed button, so a close answers `undefined`
  only one tick later: a press that arrives with it wins.
- An anchor that is gone when asked (`current` is `null`) answers with the choice at the bottom centre of the window.
- A second request while one is open answers the first one `undefined` and takes its place. React Native cannot close an
  open `Alert`, so on iOS the first alert stays under the second and its buttons do nothing. This is accepted.
- Without a host, and when the host goes (signing out), a request answers `undefined`: nothing was confirmed.

`shortcut:` React Native measures a view inside a sheet from the sheet's own top edge. There the dialog opens about
62 pt above its control. No planned screen asks for a choice inside a sheet today. The comment in the code says so.

## 4. Movement

- `Slide` moves with `springTo` from `motion/useSpring.ts` in place of `Animated.timing`. With reduced motion it is
  put in place at once, as now. It moves the iOS toast, the pill and the refusal notice (#1429).
- `springTo` gets an optional release speed and an optional rest threshold. `Slide` passes half a point: with React
  Native's own, a leaving toast would count as gone only after about 1.2 s. `useSpring` keeps the default, because it
  also moves an opacity.
- Swiping the iOS toast: it follows a finger that moves down, and resists one that moves up. Let go, the spring takes
  over the finger's speed. It closes when the place it is heading for is past half its height, and returns otherwise.
  That place is the distance so far plus 499 ms of travel at the release speed (Apple's projection). The rule is a
  plain function with a test, in `motion/`. A swipe is `dismiss`: nobody acted.
- React Native's `PanResponder` is enough and works in the overlay window. A gesture library is not added for this.
- The close button stays, for screen readers.

## 5. Vibration

`confirm(…)` plays one light tap when the answer is a destructive action, on both platforms, with `confirmed` from
`apps/native/src/feedback/haptics.ts`. Cancel gives none, and neither does a press the store ignores, so the store
plays it.

## Risks

- **A snackbar that never shows**, because `onLayoutContent` does not fire for an empty host. Compose reports a first
  size even when it is zero, by its source. It is the first thing to try on a phone; the fallback is to repeat the
  call on the next frame while it is refused.
- **Removing the host cuts Material's fade out.** A closed or replaced snackbar goes at once.
- **A Release build on Android** drops classes a debug build keeps (R8), so the new module needs one there.
- **Native builds:** `@expo/ui` needs one on each platform. Everyone on a build without it gets an error for a missing view.
