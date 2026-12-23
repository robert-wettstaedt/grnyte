# Tasks

Paths are under `apps/native/`. "Plan" is `openspec/changes/add-native-app`.

## 1. Remove first

- [x] 1.1 Nothing to remove: no form, modal or leave question exists in the app yet.

## 2. Frame

- [x] 2.1 `src/app/(modals)/_layout.tsx` and the root layout: the group as one modal over the tabs.
- [x] 2.2 `src/forms/FormScreen.tsx` with `FormBar`, `FormBody` and `CloseButton`. The page draws its bar through Expo Router's stack, which Storybook lacks, so the sample form shows its states.
- [x] 2.3 `src/forms/useLeaveGuard.ts`, `form_discard` in both message files.
- [x] 2.4 `src/forms/fields/`: each system's text field, and `FieldGroup`, which joins up to three. A failure shows at
      the first field to blame, which takes the focus, or in a dialog when no field shows it.
- [x] 2.5 `src/temp/form/`: a sample form and a sample form with steps, opened from the Feed page.
  - Apply note: no Node test. The frame is components and navigator calls, which have no test runner here; section 3
    drives each rule.

## 3. Checks

- [x] 3.1 iPhone simulator: an untouched form closes on Cancel and on a swipe without asking; with input both ask,
      Cancel keeps the input and Discard closes; saving closes without asking, onto the new page, and back from there
      reaches the opener.
- [x] 3.2 iPhone simulator, steps: back goes to the first step without asking and keeps its input; a swipe on the
      second step asks and discards the whole form.
- [x] 3.3 Android phone: the same with the close cross and the system's back.
- [x] 3.4 The verification matrix of `/grnyte-verify-native`.
- [x] 3.5 The sweep over the touched paths: prettier, eslint, tests, typecheck, `expo export` for both platforms,
      `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [later] #1439 The on-device story browser crashes on a story with args.
- [later] #1444 The required-update page cannot show over an open form on iOS.
- [later] #1270 At the largest text size Android cuts the leave question off after two lines, as every system dialog
  title. The app's own confirm dialog has to wrap it.
