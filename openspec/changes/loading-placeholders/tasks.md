# Tasks

## 1. Shared waiting parts

- [x] 1.1 Add `loading/waiting/useDelayedTrue.ts` (`useDelayedTrue(value, ms): boolean`) with `useDelayedTrue.test.ts` written red first (fake timers; false before ms, true after, resets on false/unmount). Add the one new i18n key `common_takingLonger` to `packages/shared/messages/en.json` and `de.json` (sorted, no em-dashes; `common_retry` exists, not used for this note).
- [x] 1.2 Add `loading/waiting/WaitingIndicator.tsx` with props `visible`, `slow`: renders RN `ActivityIndicator` in the `useTheme()` colour, fades in over 180 ms when `visible` (instant under reduced motion), and swaps to one inline note in `common_takingLonger` when `slow` (no Retry); `WaitingIndicator.stories.tsx` shows hidden, visible and slow states (`visible`/`slow` args only).
- [x] 1.3 Extend `LoadingScreen` with optional `shown?: boolean` that triggers the same one-time announcement as `ShownContext` (via `announceOnce`); it is covered by the device/a11y pass, not by `announceOnce.test.ts` (which stays pure).

## 2. Disabled real form for edit screens

- [x] 2.1 (superseded by the central path) Reuse `FormBody`'s `busy` disabling (iOS `disabled(busy || waiting)`, Android `pointerEvents="none"` + `importantForAccessibility="no-hide-descendants"`) through a new `waiting` prop on `Body`/`FormScreen`, dimming the form content to 0.55 opacity on both platforms; no per-field context is needed.
- [x] 2.2 Change `EditNotice`/`FormWaiting`: `EditNotice` accepts `children` and passes to `FormWaiting`, which wraps in `LoadingScreen` with `shown={indicator}`, computes `indicator = useDelayedTrue(true, 500)` and `slow = useDelayedTrue(true, 10_000)` once, and renders `FormScreen` with `waiting` and `indicator` in `FormBar`'s save slot (iOS `Stack.Toolbar` and Android bar) with the save/check action not drawn; Cancel/Back unchanged. `FormWaiting`'s 500 ms `common_syncing` timer and `m` import are gone.
- [x] 2.3 Update the edit screens for `state === 'waiting'`: `forms/edit/EditScreen.tsx`, `route/form/RouteScreen.tsx`, `ascents/form/AscentScreen.tsx` pass their existing field tree rendered from the context seed values with a no-op `onChange` as children; `blocks/form/BlockMove.tsx` gets its own waiting branch (not `EditNotice`/`FormBody`): `LoadingScreen` with `shown={indicator}`, a full-bleed static fill in the theme `fill`, `FormBar` with Cancel and the indicator slot; `BlockMove` owns both `useDelayedTrue` calls. Typecheck and eslint clean.

## 3. Settings waits as its real rows

- [x] 3.1 `SettingsForm` takes `settings` optional, renders its real sections dimmed and non-interactive with blank values while absent (no defaults), and enables with values when present; `usePickerRow` value optional; `Waiting` story added.
- [x] 3.2 In `app/(tabs)/profile/settings.tsx` the "render nothing" branch is removed, `SettingsForm` renders in both states, `indicator`/`slow` come from `useDelayedTrue(row === undefined, …)`, `WaitingIndicator` sits in `Stack.Screen`'s `headerRight`, and `LoadingScreen` gets `shown={indicator}`.

## 4. Unknown-structure rows (already built, kept)

- [x] 4.1 First ascensionists page: `RowPlaceholders` while `arriving` in place of rows and footer, in the universal `RNHostView`, page wrapped in `LoadingScreen`.
- [x] 4.2 Map search: results split into `list/` and `waiting/ResultWaiting.tsx` rows from `rowCount`, `ResultList` shows it for `syncing`/`waiting`, pending heading spinner held with `HOLD_MS`.

## 5. Checks and device verification

- [ ] 5.1 Device pass on iPhone simulator and Android phone: edit route, ascent, area/block, move-on-map and settings waiting states in light/dark, German, largest text, landscape, iPad/foldable, reduced motion; recording of a >500 ms wait showing no indicator until 500 ms, fade-in, and loaded state; a <500 ms wait showing no indicator; slow note after 10 s; no bare "Loading…" word on covered views; TalkBack with speech output and VoiceOver tree announce loading once when the indicator appears; disabled fields reject focus/taps and enable on arrival.
- [ ] 5.2 Sweep on touched paths: `npx prettier --write`, `npx eslint`, `npm run check -w @grnyte/native`, `npm run test:run -w @grnyte/native`, `npm run lint:duplication`, `npm run lint:unused`, `npm run lint:health`; update `apps/native/AGENTS.md` (`src/loading/`, forms paragraphs) and `stories.test.ts` only if a component without story is added (`WaitingIndicator` has one; `WaitingContext.ts` is not a component); update this change's `review.md`.
