# Tasks

Paths are under `apps/native/`. A rule in a plain `.ts` file gets its test first, seen red. Components have no test
runner there (`apps/native/AGENTS.md`), so their states are stories and are seen on devices.

Seams under test: the toaster (what is visible, for how long, what each `onClose` hears), the open confirm request (who
answers it and with what), and where a swiped toast goes. Not covered by them: layout, movement, announcements.

## 1. Expo UI

- [x] 1.1 Add `@expo/ui` 58.2.0 to `package.json`. Verify: `npm ls react react-native
react-dom @powersync/common @tanstack/db` shows one copy of each.

## 2. One toast at a time

- [x] 2.1 `src/ui/toast/toast.ts` (modify): remove `MAX_VISIBLE`, the queue and its sorting first, then the rules of
      design 1. Test first: a second toast replaces the first and the first's `onClose` hears `false`; a running one
      hears `true`; an error stays while a success waits and shows afterwards with its full time; a newer one takes
      the waiting place; an error replaces an error; an Undo replaces an error and drops what waits; a clear drops
      both without `onClose`.
  - Apply note: a waiting toast that is dropped is always told, also when an error replaces an error.
- [x] 2.2 `src/ui/README.md` and decision 16 of `openspec/changes/add-native-app/design.md` (modify): one at a time.

## 3. Movement

- [x] 3.1 `src/ui/motion/useSpring.ts` (modify): the release speed and a rest threshold, both optional. `src/ui/motion/Slide.tsx`
      (modify): `springTo` and `useReducedMotion`, without `SLIDE_MS`. Verify in its
      story and on the pill: it turns around when it is toggled midway, and jumps with reduced motion.
  - Apply note: the threshold sets both of React Native's, `restDisplacementThreshold` and `restSpeedThreshold`.
- [x] 3.2 `src/ui/motion/swipe.ts` (create): where a released toast goes. Test first: a slow short drag returns, a long
      one closes, a short flick down closes, a flick up returns, a drag up is resisted.
- [x] 3.3 `src/ui/toast/ToastCard.tsx` and `ToastHost.tsx` (modify): the slide moves into the card, which follows the
      finger. Verify on iOS: a swipe on an Undo toast reports that nobody acted.

## 4. The Android snackbar

- [x] 4.1 `src/ui/toast/ToastCard.android.tsx` (create): design 2, with its colours; the comment in
      `surface.android.tsx`, or that file, goes. Verify on the phone, light and
      dark: a snackbar appears, an error goes after 8 s, an Undo stays, a second toast replaces the first, Undo and
      the close button answer, and it stands above the tab bar, a sheet and the keyboard.

## 5. The confirm step

- [x] 5.1 `src/ui/confirm/request.ts` (create): the open request. Test first: it answers once, a second request
      answers the first with nothing, no host and a leaving host answer nothing, a press after that is ignored, a press
      that arrives with the closing wins.
- [x] 5.2 `src/ui/confirm/ConfirmHost.tsx` and its story (create), mounted in `src/app/_layout.tsx`; the confirm buttons
      leave the story of `ToastHost`; and `confirm.ts` (modify): the alert and the choice at its control through the
      store; `ActionSheetIOS` and the `shortcut:` comment go. Verify on iOS: each button's answer, at the top, at the
      bottom and in a modal.
  - Apply note: an open alert has its own window, so it stays above a choice that is asked for after it.
- [x] 5.3 `src/ui/confirm/ConfirmHost.android.tsx` (create) and `confirm.android.ts` (modify): `AlertDialog`; the
      `shortcut:` comment goes. Verify on the phone: each button's answer, the error colour in light and dark, Back, a tap outside, two
      actions, a request made in the background.
- [x] 5.4 `src/ui/README.md` (modify): `confirm` needs its host, and answers nothing without one. Leaving a real form
      is wired and verified in the change of #1269, which merges after this one.

## 6. Vibration

- [x] 6.1 `src/feedback/haptics.ts` and `src/ui/confirm/` (modify): a light tap for a confirmed destructive action, after #1325 is on `develop`.
      Test first: destructive action yes, second destructive action yes, plain action and Cancel no.

## 7. Verification

- [x] 7.1 prettier, eslint, the native tests, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 7.2 A Release build on Android starts, and shows a snackbar and a dialog. A missing keep rule goes into
      `app.config.ts`.
- [x] 7.3 `/grnyte-verify-native` on an iOS simulator and the Android phone, light and dark, with the largest text and
      reduced motion. TalkBack speaks a snackbar as it appears and reaches its Undo.

## Discovered

- [x] D1 [blocks-PR] Leaving a form (#1269) needs an action sheet on iPhone, as Apple asks for unsaved changes, once the
      owner agrees. Its call has one action and no anchor, and stays as it is. After a swipe down there is no control to
      open at, also on an iPad. A tap outside answers `undefined`. A failed save can open an alert while it is open:
      both must stay answerable. Verify each on iOS.
- [x] D2 [blocks-PR] The Android dialog also shows a message with only an OK button: the forms' error dialog
      (`src/forms/showRefusal.android.ts`, #1269) needs Material's too. The confirm store answers a choice, so this
      needs a request of its own kind. Verify on the phone, also over an open question.
- [x] D3 [blocks-PR] Once the owner agrees and #1429 is on `develop`: the drawn card on Android takes Material's
      colours (inverse surface, action in inverse primary), 14 sp text, action weight 500 and a tinted pressed state, in
      `useToastColors`, `ToastSurface` and `ToastAction`.
- [x] D4 [blocks-PR] An Undo stays until it is used, closed or replaced by a newer Undo, and another toast only covers
      it (design 1). `toast.ts`, the Android card, and the refusal notice without its 8 s. Test first: it comes back and
      is not told that it closed; a newer Undo ends it, also while covered; a caller's time runs on while covered.
