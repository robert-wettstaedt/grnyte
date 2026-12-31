# Proposal

## Why

Some screens of the native app wait with nothing or with the bare word "Loading…", although the app already has
placeholder rows for unknown-structure content (`apps/native/src/loading/`, from #1323). The owner saw an edit
form open as a blank page with "Loading…" under its title. The owner then chose the look for fixed forms: the
real form appears at once, dimmed and disabled, with one system progress indicator in the top bar that fades
in after 500 ms while the wait continues (owner decision, design.md, "Look").

## What Changes

- **Fixed edit forms wait as the real form.** `RouteScreen`, `AscentScreen` and `EditScreen` (area and block),
  when `state === 'waiting'`, render their real field tree with their context seed values (empty, or today's
  date for a new ascent) and a no-op `onChange` inside `WaitingContext`: fields are dimmed (55% opacity) and
  non-interactive, the screen reader skips them while waiting, the top bar's save/check action is not shown
  while waiting and is replaced by the indicator once it appears, Cancel/Back stays active. Save is never shown
  in a disabled state (Android never disables Save; AGENTS.md). No bare "Loading…" word, no placeholder field
  rows.
- **BlockMove has its own waiting branch** (not through `FormBody`): its bar (`FormBar`) with Cancel and the
  indicator slot, over a full-bleed static fill in the theme's placeholder colour (no `Placeholder` pulse that
  would announce at 250 ms).
- **One delayed top-bar indicator.** New `loading/waiting/` modules: `WaitingContext.ts` (context, no JSX),
  `useDelayedTrue.ts`, `WaitingIndicator.tsx` + story. The screen or wrapper that owns the wait computes
  `const indicator = useDelayedTrue(waiting, delay)` and `const slow = useDelayedTrue(waiting, slowAfter)` and
  passes `visible={indicator}`, `slow={slow}` to `WaitingIndicator` and `shown={indicator}` to `LoadingScreen`.
  RN `ActivityIndicator` tinted from `useTheme()`; unseen for 500 ms, 180 ms fade-in; after 10 s replaced by one
  inline note (`common_takingLonger`, new key en + de); no Retry (live device query).
- **Settings** shows its real sections dimmed and disabled with blank values (no defaults) inside
  `WaitingContext`, disables picker rows with no selected value (`usePickerRow` value optional), and carries the
  same indicator in `Stack.Screen`'s `headerRight`; the route owns both `useDelayedTrue` calls and passes
  `shown` to `LoadingScreen`.
- **Unknown-structure content keeps shaped placeholder rows** (already built and unchanged): first ascensionists
  page and map search results.
- `EditNotice`/`FormWaiting` gain the seam for this: `EditNotice` takes `children` (the field tree), `onCancel`, `title`, `missing`, `state`; `FormWaiting` wraps in `LoadingScreen` (`shown={indicator}`), computes both `useDelayedTrue` values (it mounts exactly when the wait begins), and renders `FormScreen` with `waiting` (disabled, dimmed, no save action) and `indicator` in the bar.

**Non-goals**

- The sync that arrives late; sync-status pill, start spinner and the existing sync-status `common_syncing`
  labels on other views.
- Photos (#1891, #1779).
- Showing a server copy before it is final (as before).
- Defaults for settings rows (the existing comment: defaults would pass for the account's choices).
- Announcing the loaded state: no mechanism exists and the spec does not ask for one.

## Capabilities

### New Capabilities

- `interface/native-loading`: how the native app waits for content it does not have: fixed forms as the real
  disabled form with a delayed top-bar indicator; unknown-structure content as shaped placeholder rows with a
  short hold; one loading announcement for a screen reader.

### Modified Capabilities

(none)

## Impact

Affected modules under `apps/native/src/`:

- `loading/waiting/` (new: `useDelayedTrue.ts` + test, `WaitingIndicator.tsx` + story),
  `loading/screen/LoadingScreen.tsx` (optional `shown` prop), `loading/Placeholder.tsx` (`HOLD_MS`).
- `forms/row/FormWaiting.tsx`, `forms/row/EditNotice.tsx`, `forms/FormScreen.tsx`, `forms/FormBody.tsx`,
  `forms/FormBody.android.tsx`, `forms/actions/FormBar.tsx`, `forms/actions/FormBar.android.tsx`,
  `forms/actions/bar.ts`, edit screens: `forms/edit/EditScreen.tsx`, `route/form/RouteScreen.tsx`,
  `ascents/form/AscentScreen.tsx`, `blocks/form/BlockMove.tsx`.
- `forms/fields/firstAscensionists/RowSections.tsx`, `FirstAscensionistsPage(.android).tsx` (done earlier).
- `map/explore/results/` split into `list/` and `waiting/` (done earlier).
- `settings/SettingsForm.tsx`, `app/(tabs)/profile/settings.tsx`, `map/explore/filter/rows/usePickerRow(.android).tsx`.
- `packages/shared/messages/en.json` and `de.json` (one new key: `common_takingLonger`).
- `apps/native/AGENTS.md` (`src/loading/` and forms paragraphs); `apps/native/src/stories.test.ts` only if a
  component without a story is added (`WaitingIndicator` has one; `WaitingContext.ts` is not a component).

No route URL, remote export, manifest id or synced table/column changes. No new dependency.
