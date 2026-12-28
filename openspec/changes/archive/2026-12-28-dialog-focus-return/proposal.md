# Proposal

## Why

Deleting an ascent from a route's ascents list removes the row while its confirm dialog is still open. The dialog then hands focus back and reads a prop of the removed row. Svelte logs `derived_inert`, and focus ends on `body`, so keyboard and screen reader users lose their place in the list.

The cause is in the shared `Dialog.svelte`, not in the ascent row: the library behind it reads `finalFocusEl` after the component is gone. Every confirm step whose action removes what it was opened from can do the same.

## What Changes

- `Dialog.svelte` returns focus itself and turns off the library's own return (`restoreFocus={false}`). It decides where focus can go when it opens, so nothing is read from a removed component when it closes.
- Focus goes back to the button that opened the dialog. If that is gone, it goes to the closest surrounding element that is still on the page.
- When it was opened from a menu that has closed, focus goes back to the menu's button. `Modal.svelte` links that button to its content, so the dialog can find it.
- Callers do not change.

A trial in a throwaway test reproduced the bug (one warning, focus on `body`). With this approach there was no warning, focus landed on the surrounding list, and a dialog whose row stayed still returned focus to its button.

Alternatives not taken:

- **Close the dialog before running its action.** It loses the pending state that blocks a second tap, which the server-backed callers (dismissing a report, undoing a decision) need.
- **Pass a focus target from each caller.** The library still reads that prop too late, so the warning stays.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface/confirmations`: adds where focus goes when a confirm step closes.

## Non-goals

- The warning inside the library itself.
- `Modal.desktop.svelte`, `MediaViewer.svelte` and `BlockGeolocationConfirm.svelte`, which use the library's dialog directly. If the drive shows the same fault there, it gets its own issue.
- The native app, which has its own dialogs.
- An announcement for screen readers: the toast "Ascent deleted" already covers it.

## Impact

- Code: `Dialog.svelte`, `returnFocus.ts` and `Modal/Modal.svelte` in `apps/web/src/lib/components/overlay/`, their tests, and the focus ring rule in `apps/web/src/app.css`.
- Behaviour reaches every user of that component: ascent rows, media deletion, the removal choice, favorites, the report queue, moderation decisions, tags, map layers, leaving a region and the sign-out guard.
- No URL, remote function, table, mutator or copy changes, so tabs already open are not affected by the deploy.
