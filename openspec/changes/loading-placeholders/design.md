# Design

## Context

`apps/native/src/loading/` (from #1323) holds `LoadingScreen` (one announcement per screen through
`ShownContext` + `announceOnce`), `Placeholder` (`HOLD_MS` 250 ms, calls `ShownContext.shown()`), `LoadingText`,
`row/Row`, `row/RowPlaceholders`, `useLater.ts`. The edit screens (`RouteScreen`, `AscentScreen`, `EditScreen`
for area and block) own their field trees; their contexts' seed values are already empty while waiting.
`BlockMove`'s ready state is `LocationMap` with its own `FormBar`, not `FormScreen`/`FormBody`. `settings.tsx`
rendered nothing while its live query's `row` was `undefined`; `SettingsForm` took a required `settings`;
`usePickerRow` took a required `value`. `FormBar` owns Cancel + save/check; on Android Save is never disabled
(AGENTS.md). `forms/row/` was at the 7-module limit; `loading/` has room.

## Decisions

1. **The form's own `busy` path does the disabling.** `FormBody` disables the iOS SwiftUI `Form` (and hides it
   from VoiceOver with `accessibilityHidden(waiting)`), and on Android sets `pointerEvents="none"` and
   `importantForAccessibility="no-hide-descendants"`, through a new `waiting` prop on `Body`/`FormScreen`. Both
   dim the form content (and `pinned`) to 0.55 opacity. `SettingsForm` wraps its sections in a 0.55-opacity
   `View` with the same accessibility hiding and `pointerEvents="none"`.
2. **Waiting is the same form, not a branch.** On `state === 'waiting'`, `RouteScreen`, `AscentScreen` and
   `EditScreen` render the same `FormScreen` they use when ready, with their existing field tree from the
   context seed values and a no-op `onChange`/navigation handlers, and `waiting`. `EditNotice` now only shows
   `FormNotice` for `missing`/`denied`; `FormWaiting` is gone. `FormBody`'s `Form` and every field therefore stay
   mounted while the row arrives and enable in place. The save/check action is not drawn while waiting (Android
   never disables Save; iOS grey-out rule untouched).
3. **BlockMove's own waiting branch.** `FormBody` is a padded, scrolling `Form`/`ScrollView`, so `BlockMove`
   renders `LoadingScreen` with a full-bleed static fill in the theme's `fill` (not `Placeholder`, which would
   call `ShownContext` at 250 ms) and the same `FormBar` with Cancel and the indicator slot.
4. **One owner of the clocks.** `loading/waiting/useDelayedTrue.ts`: `useDelayedTrue(value, ms)` turns true only
   after `value` stayed true for `ms` and clears the timer on false/unmount. `FormScreen` computes
   `indicator = useDelayedTrue(waiting === true, 500)` and `slow = useDelayedTrue(waiting === true, 10_000)`;
   `BlockMove` and `settings.tsx` do the same from their waiting flag. `WaitingIndicator` is presentational:
   `{ visible, slow }`; hidden while `!visible`, otherwise RN `ActivityIndicator` with `accessibilityLabel`
   in `useTheme().muted`, fades in over 180 ms (instant under reduced motion), and swaps to the
   `common_takingLonger` note when `slow`. No Retry; spinner keeps turning under reduced motion.
5. **Announcement.** `LoadingScreen` gains an optional `shown?: boolean` prop; when true it announces the
   loading string once through `announceOnce`. `FormScreen` and `settings.tsx` pass `shown={indicator}` so the
   announcement fires at 500 ms; a wait under 500 ms announces nothing. No loaded-state announcement is added.
6. **Settings.** `settings.tsx` renders `SettingsForm` in both states, computes both `useDelayedTrue` values
   from `row === undefined`, renders `WaitingIndicator` in `Stack.Screen`'s `headerRight`, and passes `shown`
   to `LoadingScreen`. `SettingsForm` takes `settings?` and wraps `SettingsRows` (its own module, so neither
   function is a complexity hotspot); `usePickerRow` (both platforms) accepts `value?: Value` and shows no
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

- `FormBody` hides the whole `Form` from VoiceOver while waiting (`accessibilityHidden`), so on Android/iOS
  the in-form title/subtitle is also silent while loading; the navigation bar title remains.
- The slow note can wrap at very large text sizes in the Android header.
- Settings blank rows read as loading with the indicator; checked on both devices.
- `FormScreen`, `FormBar`, `RouteScreen`, `AscentScreen`, `EditScreen`, `BlockMove` are `ROUTE_ONLY` in
  `stories.test.ts`; only `WaitingIndicator.tsx` has a story. The hook has a Node test; screens were checked
  through the settings waiting story and the indicator stories on device.

## Migration Plan

None: no schema, sync, route or API change. Rollback is reverting the pull request.

## Subtract and test first

Before adding: `FormWaiting` (500 ms `common_syncing` timer and `m` import) was removed; `settings.tsx` lost its
render-nothing branch; `usePickerRow`'s value became optional; `SettingsForm`'s rows moved to `SettingsRows`.
New code: `loading/waiting/` (`useDelayedTrue` + test, `WaitingIndicator` + story) only.
