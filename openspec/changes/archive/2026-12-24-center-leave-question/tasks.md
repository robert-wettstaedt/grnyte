# Tasks

## 1. Ask with an alert

- [x] 1.1 Drop `sheet: true` from `useLeaveGuard` and the `sheet` option from `ui/confirm`, its story and `README.md`.
      The type check finds every use left.
- [x] 1.2 Add the scenario for leaving a form to `interface/confirmations` of `add-native-app`, and name it in the
      overlay table of its design.

## 2. Check it

- [x] 2.1 On the iPhone simulator, in portrait and landscape, light and dark, English and German, and at the largest
      text: Cancel and the swipe down ask in the middle, also with the keyboard open. Cancel keeps the input and the
      next attempt asks again. Discard closes the form.
  - Apply note: a form on an iPhone in landscape fills the screen, and iOS offers no swipe down there, also for an
    untouched form.
- [x] 2.2 The same ways out from both steps of the form with steps.
- [x] 2.3 The same ways out on the iPad simulator, and a tap beside the sheet in landscape.
- [x] 2.4 Try two taps on Cancel at the same time, and a save that ends under the open question: one alert shows, and
      the form is not locked.
- [x] 2.5 Run prettier, eslint, vitest in `apps/native`, the typecheck, `lint:unused`, `lint:duplication` and
      `lint:health` over the touched paths.
  - Apply note: `lint:unused` reports one unresolved import in a fresh worktree, the web app's generated paraglide
    runtime in `apps/web/.storybook/LocaleDecorator.svelte`. It is not of this change.
