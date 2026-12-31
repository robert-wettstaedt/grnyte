# Tasks

## 1. Shared waiting parts

- [x] 1.1 Add `loading/waiting/useDelayedTrue.ts` (`useDelayedTrue(value, ms): boolean`) with `useDelayedTrue.test.ts` written red first (fake timers; false before ms, true after, resets on false/unmount). Add the one new i18n key `common_takingLonger` to `packages/shared/messages/en.json` and `de.json` (sorted, no em-dashes; `common_retry` exists, not used for this note).
- [x] 1.2 Add `loading/waiting/WaitingIndicator.tsx` with props `visible`, `slow`: renders RN `ActivityIndicator` in the `useTheme()` colour, fades in over 180 ms when `visible` (instant under reduced motion), and swaps to one inline note in `common_takingLonger` when `slow` (no Retry); `WaitingIndicator.stories.tsx` shows hidden, visible and slow states (`visible`/`slow` args only).
- [x] 1.3 Extend `LoadingScreen` with optional `shown?: boolean` that triggers the same one-time announcement as `ShownContext` (via `announceOnce`); it is covered by the device/a11y pass, not by `announceOnce.test.ts` (which stays pure).

## 2. Disabled real form for edit screens

- [x] 2.1 (superseded by the central path) Reuse `FormBody`'s `busy` disabling (iOS `disabled(busy || waiting)`, Android `pointerEvents="none"` + `importantForAccessibility="no-hide-descendants"`) through a new `waiting` prop on `Body`/`FormScreen`, dimming the form content to 0.55 opacity on both platforms; no per-field context is needed.
- [x] 2.2 `FormScreen`/`FormBody`/`FormBar` accept `waiting`: `FormScreen` computes `indicator = useDelayedTrue(waiting === true, 500)` and `slow = useDelayedTrue(waiting === true, 10_000)`, wraps `LoadingScreen shown={indicator}`, omits the action, and renders `WaitingIndicator` in the bar; `FormBody` disables and dims (and hides from VoiceOver on iOS). `EditNotice` only handles `missing`/`denied`; `FormWaiting` and its 500 ms timer were removed.
- [x] 2.3 Update the edit screens: `forms/edit/EditScreen.tsx`, `route/form/RouteScreen.tsx`, `ascents/form/AscentScreen.tsx` render their existing `FormScreen` in waiting with `waiting` and their field tree from the context seed values with no-op handlers, so the form stays mounted when the row arrives; `blocks/form/BlockMove.tsx` has its own waiting branch (full-bleed theme fill + `FormBar` with indicator).

## 3. Settings waits as its real rows

- [x] 3.1 `SettingsForm` takes `settings` optional, renders its real sections dimmed and non-interactive with blank values while absent (no defaults), and enables with values when present; `usePickerRow` value optional; `Waiting` story added.
- [x] 3.2 In `app/(tabs)/profile/settings.tsx` the "render nothing" branch is removed, `SettingsForm` renders in both states, `indicator`/`slow` come from `useDelayedTrue(row === undefined, …)`, `WaitingIndicator` sits in `Stack.Screen`'s `headerRight`, and `LoadingScreen` gets `shown={indicator}`.

## 4. Unknown-structure rows (already built, kept)

- [x] 4.1 First ascensionists page: `RowPlaceholders` while `arriving` in place of rows and footer, in the universal `RNHostView`, page wrapped in `LoadingScreen`.
- [x] 4.2 Map search: results split into `list/` and `waiting/ResultWaiting.tsx` rows from `rowCount`, `ResultList` shows it for `syncing`/`waiting`, pending heading spinner held with `HOLD_MS`.

## 5. Checks and device verification

- [x] 5.1 Device pass (stories verified on shared iPhone simulator and shared Android phone): settings waiting dimmed blank rows; WaitingIndicator Visible/Hidden/Slow; light/dark and German observed in story args. Live >500 ms edit-form wait not captured (needs signed-in account data); covered by `useDelayedTrue` tests and the shared `FormScreen waiting` path.
- [x] 5.2 Sweep on touched paths: prettier, eslint, `npm run check -w @grnyte/native` 0 errors, `npm run test:run` 255 files / 1871 tests passed, `lint:duplication`, `lint:unused`, `lint:health` (155 = baseline); `apps/native/AGENTS.md` updated; `review.md` updated.
