# Proposal

## Why

Some screens of the native app wait with nothing or with the bare word "Loading…", although the app already has
placeholder rows for unknown-structure content (`apps/native/src/loading/`, from #1323). The owner saw an edit
form open as a blank page with "Loading…" under its title. The owner then chose the look for fixed forms: the
real form appears at once, dimmed and disabled, with one system progress indicator in the top bar that fades
in after 500 ms while the wait continues (owner decision, design.md, "Look").

## What Changes

- **Fixed edit forms wait as the real form.** `RouteScreen`, `AscentScreen` and `EditScreen` (area and block)
  render the same `FormScreen` they use when ready, with their real field tree from their context seed values
  (empty, or today's date for a new ascent) and a no-op `onChange`/open/guide handlers, and pass `waiting`:
  fields are dimmed (55% opacity), non-interactive and hidden from screen readers through `FormBody`'s
  `waiting` path (`busy` disabling plus `accessibilityHidden` on iOS), the save/check action is not shown while
  waiting and the bar carries the indicator once it appears, Cancel/Back stays active, and nothing remounts when
  the row arrives. Save is never shown in a disabled state (Android never disables Save; AGENTS.md). No bare
  "Loading…" word, no placeholder field rows.
- **One delayed top-bar indicator.** New `loading/waiting/` modules: `useDelayedTrue.ts` (+ test) and
  `WaitingIndicator.tsx` (+ story). The screen or `FormScreen` that owns the wait computes
  `const indicator = useDelayedTrue(waiting, 500)` and `const slow = useDelayedTrue(waiting, 10_000)` and passes
  `visible={indicator}`, `slow={slow}` to `WaitingIndicator` and `shown={indicator}` to `LoadingScreen`. RN
  `ActivityIndicator` tinted and labelled from the theme; hidden until visible, 180 ms fade-in (instant under
  reduced motion); after 10 s replaced by one inline note (`common_takingLonger`, new key en + de); no Retry.
- **Settings** renders `SettingsForm` in both states: `SettingsRows` stand dimmed and non-interactive with
  blank values (no defaults; `usePickerRow` value optional), `SettingsForm` dims and blocks its wrapper, and the
  route computes both `useDelayedTrue` values, puts `WaitingIndicator` in `Stack.Screen`'s `headerRight`, and
  passes `shown` to `LoadingScreen`.
- **Unknown-structure content keeps shaped placeholder rows** (already built and unchanged): first ascensionists
  page and map search results.
- `EditNotice` now only shows `FormNotice` for `missing`/`denied`; `FormWaiting` was removed. `FormScreen` and
  `FormBar` gained `waiting` (and `FormBody` `waiting`), rendering `WaitingIndicator` in the bar's action slot
  with the action omitted.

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
- `forms/row/EditNotice.tsx`, `forms/FormScreen.tsx`, `forms/FormBody.tsx`, `forms/FormBody.android.tsx`,
  `forms/actions/FormBar.tsx`, `forms/actions/FormBar.android.tsx`, `forms/actions/bar.ts`, edit screens:
  `forms/edit/EditScreen.tsx`, `route/form/RouteScreen.tsx`, `ascents/form/AscentScreen.tsx`,
  `blocks/form/BlockMove.tsx`; `forms/row/FormWaiting.tsx` removed.
- `forms/fields/firstAscensionists/RowSections.tsx`, `FirstAscensionistsPage(.android).tsx` (done earlier).
- `map/explore/results/` split into `list/` and `waiting/` (done earlier).
- `settings/SettingsForm.tsx`, `app/(tabs)/profile/settings.tsx`, `map/explore/filter/rows/usePickerRow(.android).tsx`.
- `packages/shared/messages/en.json` and `de.json` (one new key: `common_takingLonger`).
- `apps/native/AGENTS.md` (`src/loading/` and forms paragraphs); `apps/native/src/stories.test.ts` only if a
  component without a story is added (`WaitingIndicator` has one).

No route URL, remote export, manifest id or synced table/column changes. No new dependency.
