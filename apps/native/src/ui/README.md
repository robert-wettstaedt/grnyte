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

Pairs to copy: `confirm/confirm.ts`, `toast/surface.tsx` and `toast/useBottomRoom.ts`.

## What is here

- **Toast**: `toaster.create({ title, type })` and `notifyUndo({ message, onUndo })` from `toast/toaster.ts`, from
  anywhere once the signed-in layout is mounted: one made in a screen's first effect is dropped. At most 3 show at
  once, for 5 s, a failure for 8 s, an Undo until it is closed. After an `await` on the network, check that the same
  account is still signed in before you make one.
- **Refusal notice**: `refusals/refusals.tsx` stands above the toasts and shows every queued write the server refused
  until someone answers it. A screen does nothing for it.
- **Confirm step**: `await confirm({ title, action, destructive })` from `confirm/confirm.ts` answers `'action'`,
  `'second'` or `undefined`. It is for a step that Undo cannot take back.
- **Status pill**: a navigator with `screenLayout={pillScreen}` gives each screen a pill, and a screen calls
  `usePillOffer(offer)`. An action beats a status, a state to clear and "Loading…", in that order.
- **Screens not built yet**: an entry whose screen comes with a later change calls `notYet(name)` from `notYet.ts`, with
  a name from `gaps.ts`. The change that builds the screen deletes the name, and the type check then finds the calls
  left. `scripts/ci/native-gaps.mjs` refuses a production release while a name is left.
