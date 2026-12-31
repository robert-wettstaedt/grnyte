# Design

## Context

`apps/native/src/loading/` (from #1323) holds `LoadingScreen` (one announcement per screen through
`ShownContext` + `announceOnce`), `Placeholder` (`HOLD_MS` 250 ms, calls `ShownContext.shown()`), `LoadingText`,
`row/Row`, `row/RowPlaceholders`, `useLater.ts`. `forms/row/FormWaiting.tsx` today opens an empty form with
`m.common_syncing()` after 500 ms; `EditNotice` routes `state === 'waiting'` to `FormWaiting` and passes no
field tree. The edit screens (`RouteScreen`, `AscentScreen`, `EditScreen` for area and block) own their field
trees; their contexts' seed values are already empty while waiting. `BlockMove`'s ready state is `LocationMap`
with its own `FormBar`, not `FormScreen`/`FormBody`. `settings.tsx` renders nothing while its live query's
`row` is `undefined`, on purpose ("defaults would pass for the account's choices"); `SettingsForm` takes a
required `settings`; `usePickerRow` takes a required `value`. `FormBar` owns Cancel + save/check; on Android
Save is never disabled (AGENTS.md). `forms/row/` is at the 7-module limit; `loading/` has room.

## Decisions

1. **The form's own `busy` path does the disabling.** `FormBody` already disables the iOS SwiftUI `Form`
   and on Android sets `pointerEvents="none"` and `importantForAccessibility="no-hide-descendants"` for
   `busy`; a new `waiting` prop on `Body`/`FormScreen` reuses it and dims the form content to 0.55 opacity
   (iOS `Host` style, Android content `View` style; `SettingsForm` dims its own sections with a 0.55-opacity
   `View` since it does not use `FormBody`). No per-field wiring and no context are needed.
2. **The real form is the waiting form.** On `state === 'waiting'`, `RouteScreen`, `AscentScreen` and
   `EditScreen` pass their existing field tree rendered from the context seed values with a no-op `onChange`
   to `EditNotice` → `FormWaiting` (which passes them as `children`). `EditNotice` takes `children`, `onCancel`,
   `title`, `missing`, `state`; `missing`/`denied` keep `FormNotice`. `FormWaiting` wraps in `LoadingScreen`,
   provides `WaitingContext` true, renders the body in `FormBody`, and puts `WaitingIndicator` in `FormBar`'s
   save/check slot with the save/check action omitted from 0 ms (Android never disables Save; iOS grey-out
   rule untouched). Cancel/Back unchanged.
3. **BlockMove's own waiting branch.** Since `FormBody` is a padded, scrolling `Form`/`ScrollView`, `BlockMove`
   does not use `EditNotice`/`FormWaiting` while waiting: it renders `LoadingScreen` with a full-bleed static
   fill in the placeholder colour (not `Placeholder`, which would call `ShownContext` at 250 ms) and the same
   `FormBar` with Cancel and the indicator slot.
4. **One owner of the 500 ms clock.** `loading/waiting/useDelayedTrue.ts`: `useDelayedTrue(value, ms)` turns
   true only after `value` stayed true for `ms` (cleared on false/unmount). The wrapper that owns the wait
   computes `indicator = useDelayedTrue(waiting, 500)` and `slow = useDelayedTrue(waiting, 10_000)` once:
   `FormWaiting` for edit forms (it mounts when waiting begins), `BlockMove`'s waiting branch, and
   `settings.tsx` for settings. `WaitingIndicator` is presentational: `{ visible, slow }`; it renders RN
   `ActivityIndicator` in the `useTheme()` colour, fades in over 180 ms when `visible` (instant appearance
   under reduced motion), and swaps to the `common_takingLonger` note when `slow`. No Retry. Spinner
   turns under reduced motion; no other motion.
5. **Announcement.** `LoadingScreen` gains an optional `shown?: boolean` prop; when true it announces the
   loading string once through the existing `announceOnce`, same as `ShownContext`. Forms pass
   `shown={indicator}` so the announcement fires at 500 ms; a wait under 500 ms announces nothing. No
   loaded-state announcement is added (none exists; the spec does not ask).
6. **Settings.** `settings.tsx` removes the render-nothing branch, renders `SettingsForm` in both states,
   computes both `useDelayedTrue` values from `row === undefined`, renders `WaitingIndicator` in
   `Stack.Screen`'s `headerRight` (a small component reading `visible`/`slow`), and passes `shown` to
   `LoadingScreen`. `SettingsForm` takes `settings` optional and renders its real sections inside
   `WaitingContext` with blank values; `usePickerRow` (both platforms) accepts `value?: Value` and shows no
   selected label when undefined.
7. **Unknown-structure rows unchanged** (built earlier): first ascensionists `RowPlaceholders` in `RNHostView`
   inside `LoadingScreen`; results `list/` + `waiting/ResultWaiting` rows from `rowCount` in `LoadingScreen`,
   pending heading spinner with `HOLD_MS`.
8. **Exceptions to "nothing moves"**: route tags group, block location group and ascent `about` card appear
   once on arrival; descriptions take their own lines; search result rows keep kind/text height differences;
   `BlockMove`'s map area is a static fill.

## Look

- **Chosen** (user, 2026-12-31, after mockups): disabled real form; one top-bar system progress indicator
  after 500 ms (180 ms fade), slow note after ~10 s; no skeleton/redaction for fixed forms.
- **Effort**: medium. **Deviation**: none — HIG Loading/Progress indicators ("for a moment or two use progress
  indicators", keep them moving), M3 one indicator at the top for the whole group, NN/g nothing under ~1 s.

## Risks / Trade-offs

- Every field component and its `.android` variant must honour `WaitingContext`; a missed one stays tappable.
  Device pass over every field type plus grep for `WaitingContext` in each field module.
- Settings blank rows read as loading with the indicator; checked light and dark on device.
- The delay and slow note have one owner per wait; `WaitingIndicator` stays presentational so stories control
  `visible`/`slow`.
- `FormWaiting`, `FormBar`, `RouteScreen`, `AscentScreen`, `EditScreen`, `BlockMove` are `ROUTE_ONLY` in
  `stories.test.ts`; `WaitingContext.ts` is not a component, so only `WaitingIndicator.tsx` has a story
  (none needed in `NO_LOOK`). The hook is covered by its Node test; screens by the device pass.

## Migration Plan

None: no schema, sync, route or API change. Rollback is reverting the pull request.

## Subtract and test first

Before adding: `FormWaiting` loses its 500 ms `common_syncing` timer and its `m` import; `settings.tsx` loses
its render-nothing branch and comment; `usePickerRow`'s required `value` becomes optional. New code:
`loading/waiting/` (context, hook + test, indicator + story) only.

Test seams: `useDelayedTrue` Node test with fake timers (red first); `WaitingIndicator` story with `visible`/
`slow` props; existing row stories for first ascensionists and search results; device pass for timing,
screen readers, reduced motion and disabled fields.
