# Proposal

## Why

On a phone, a confirm step opened from inside a bottom sheet appears behind that sheet. Deleting an ascent from a day of the activity calendar is the known case: neither Cancel nor "Delete ascent" can be seen or tapped.

The shared `Dialog.svelte` is fixed at `z-50`. A sheet with a scrim starts at 60 and rises by ten per sheet it sits on (`Modal/layout/depth.ts`), and the dialog does not use that depth.

Raising the dialog alone replaces one fault with another. The sheet library closes a sheet on any click outside it and on Escape, and a confirm step counts as outside. A trial in a throwaway test, with the dialog inside a sheet, showed that pressing the main action, the card's text, the space beside the card, or Escape each closed the sheet. Only Cancel did not, because the dialog library stops that click.

## What Changes

- `Dialog.svelte` reads the depth `Modal.svelte` already publishes and stacks above the sheet or panel it is in. Out on the page it stays at `z-50`, so nothing changes there.
- While a confirm step is open, the sheet it is in ignores outside clicks and Escape. `Modal.svelte` publishes a hold together with the depth, `Dialog.svelte` takes it while open, and `Modal.mobile.svelte` passes it to the library as `disableClosing`.
- In a sheet, the step's backdrop takes the press beside the card and closes the step on the finished tap. The page has no pointer events under a dialog, but a sheet has them again, so that press went through to the sheet's rows. The library's own closing on an outside press is off there: it closes on the press, and the click that follows would then reach the sheet.
- `ProfileView.svelte` closes the day panel, and clears the selected day, once that day has no ascent left. The phone sheet did that only through the fault above, and the desktop panel stays open and empty today.

Three facts behind the hold:

- The hold is let go on a zero timer. The click or key that closes the confirm step reaches the sheet's own listener afterwards, and would close it. Chrome shows this with a real Escape, jsdom does not.
- The count of holds is changed inside `untrack`, or the effect that takes the hold runs itself again without end.
- `disableClosing` is added where the settings are passed on, not inside the derived `settings`. The library appends a point to the `snapPoints` array it is given, so computing `settings` again would make a sheet with one snap point full height.

Alternatives not taken:

- **Stop every click at the dialog.** It does nothing for Escape.
- **A fixed higher level for every dialog.** Sheets nest without a limit, and it would change the stacking on pages that are fine.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/confirmations`: adds where a confirm step stacks, and what happens to the sheet or panel under it.

## Non-goals

- `MediaViewer.svelte`, which uses the library's dialog directly. On a phone it opens behind the sheet it was opened from (the calendar's day, the activity log), which is a fault of its own (#1738).
- `BlockGeolocationConfirm.svelte`, which uses the library's dialog directly and is not opened from a sheet.
- The explore map's own sheet, which does not close on outside clicks.
- The Filter panel's focus on Explore (#1685).
- The native app.

## Impact

- Code: `Dialog.svelte`, `Modal/Modal.svelte`, `Modal/Modal.mobile.svelte`, `Modal/types.ts` and `Modal/layout/depth.ts` in `apps/web/src/lib/components/overlay/`, their tests, and `ProfileView.svelte`.
- On desktop, a confirm step inside a side panel moves from level 50 to above that panel. The panel itself does not change.
- No URL, remote function, table, mutator or copy changes, so tabs already open are not affected by the deploy.
