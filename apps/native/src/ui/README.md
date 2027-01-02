# Overlays and shared components

## Where a platform difference lives

A screen never asks which platform it runs on. It calls one component or function, and that one differs inside.

1. Look for a component that already differs by itself: a native stack, `Alert`, an `@expo/ui` universal component.
2. If none does, write two files with the same exports and types:
   - `<name>.tsx` (or `.ts`) for iOS. TypeScript, the stories and the tests read this one.
   - `<name>.android.tsx` for Android. Metro takes it there.
3. Put only the difference in the pair. What both share, and every rule, goes in a plain `.ts` file with a Node test.

A pair names the same props in the app's words (`destructive`), not a platform's (`buttonNegative`). A value that
differs, and nothing else, may use `process.env.EXPO_OS` inside such a component, but never in a screen.

Pairs to copy: `confirm/ConfirmDialog.tsx`, `toast/surface.tsx` and `toast/useBottomRoom.ts`.

## What is here

- **Toast**: `toaster.create({ title, type })` and `notifyUndo({ message, onUndo })` from `toast/toaster.ts`, from
  anywhere once the signed-in layout is mounted: one made in a screen's first effect is dropped. One shows at a
  time, for 5 s, a failure for 8 s. A new one replaces it, but what has no action waits behind a failure. An Undo stays
  until it is used, closed or replaced by a newer Undo: any other toast covers it and it comes back. Give a `duration`
  only where the server stops accepting the Undo. After an `await` on the network, check that the same
  account is still signed in before you make one.
- **Refusal notice**: `refusals/refusals.tsx` stands above the toasts and shows every queued write the server refused
  until someone answers it. It waits while a form is open. Open shows the write in its form again, for the writes that `openHref` names. A screen does nothing for it.
- **Content notice**: `<ContentNotice icon title description action />` from `notice/ContentNotice.tsx` stands in for
  content a page does not have: an empty list, a filter or search without a match, an entry that is gone, a read that
  failed. One sentence that helps, and a button only where there is a way on. Leave the title out where the header says it.
  It stands in the middle of the room the page gives it, so the scroll content is at least as high as what shows of it:
  `useNoticeRoom()` gives it. With parts of the page below it, as on the profile, it stands at the top at its own height. In a sheet it stands at the top, in a `View` of its own height.
  `<SearchNotice query>` is the one for a search without a match. Either is read out by
  itself only with `announce`, which a page sets while it is in front.
- **Sheet**: `<Sheet title open onClose>` from `sheet/Sheet.tsx` is the system's bottom sheet over a part of a page that keeps its `open`
  and takes something back from it, such as a choice. It closes the keyboard first. `tall` for a list, which is a React Native one
  with `nestedScrollEnabled`. A sheet that is a page of its own, with an address, is a route with `presentation: 'formSheet'`, which
  leaves the keyboard open.
- **Confirm step**: `await confirm({ title, action, destructive })` from `confirm/confirm.ts` answers `'action'`,
  `'second'` or `undefined`, which is also the answer without the signed-in layout's `ConfirmHost`. It closes the keyboard
  first. It is for a step that Undo cannot take back. A `destructive` answer vibrates, so the caller adds none.
  `notify({ action, title })` says something that only needs an OK.
- **Status pill**: a navigator with `screenLayout={pillScreen}` gives each screen a pill, and a screen calls
  `usePillOffer(offer)`. An action beats a status, a state to clear and "Loading…", in that order. A screen that
  draws something of its own at the top calls `usePillRoom(height)`, and the pill floats below it.
- **Bubble**: `<Bubble open onClose>` from `bubble/Bubble.tsx` opens a small system surface out of the view it is rendered
  in, for a few choices or lines. Its children are Expo UI parts, so what goes in is a platform pair too. Render it from
  the first opening on, then only switch `open`. The tap that closes it presses no React Native part: `swallowsOutsideTap` on
  the app's outer view sees to that on iOS, where the system would pass it on. A native part, such as the tab bar, may
  still get it.
- **Screens not built yet**: an entry whose screen comes with a later change calls `notYet(name)` from `notYet.ts`, with
  a name from `gaps.ts`. The change that builds the screen deletes the name, and the type check then finds the calls
  left. `scripts/ci/native-gaps.mjs` refuses a production release while a name is left.
