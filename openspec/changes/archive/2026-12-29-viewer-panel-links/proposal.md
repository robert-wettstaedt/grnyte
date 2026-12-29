# Proposal

## Why

On desktop, links that leave the page do not work in a media viewer opened from the activity calendar's day panel. "View ascent" and the uploader's name close the viewer and the panel, and the person stays on the same page. "View ascent" was also seen to end in "Something went wrong".

The cause was recorded in the browser at 1280x800. The link starts to load the new page, and the day panel closes for it, as intended. The dialog library then also closes everything stacked on the panel, from inside the update that closes it. That goes wrong in two places:

- The viewer takes it for the person closing it and goes one step back in the history. That step cancels the link. It came 14 ms after the press.
- "View ascent" is in a popover on top of the viewer. The library closes a popover with a forced flush, and a flush inside an update makes Svelte throw. The person sees "Something went wrong".

## What Changes

- `MediaViewer` refuses to be closed by the library along with the panel under it. It stays until the new page takes it away. Close, Escape, a swipe and Back work as before. So does narrowing the window: the panel then comes back as a sheet, and the viewer goes with it.
- The popover in `Modal.desktop.svelte` closes itself when the library asks, instead of through the flush. This holds for every popover on a closing panel.

Alternatives not taken:

- **Removing the hook in `Modal.svelte` that closes a panel when the page changes.** The issue suggests to try this first. The hook is not the fault, only what sets it off, and the library closes stacked dialogs as well when the panel is taken away with its page. It is also what closes the panel when a link goes from one profile to another, where the page component stays.
- **Ignoring `closeMedia` while a link to another page is loading.** This was tried. It keeps the link alive, but "View ascent" still ended in "Something went wrong".
- **Refusing only while `navigating` is set.** SvelteKit does not set it for a link to another site, such as one in the notes of an ascent, and the panel closes for that one too.

## Non-goals

- What Back shows after such a link: the viewer opens again over the profile, without the day panel. A viewer opened from a page does the same.
- Tab leaving a viewer that was opened from a page: #1777.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `media/viewer`: adds that links in the viewer open their page, whatever the viewer was opened from.

## Impact

- Code: `MediaViewer.svelte`, `Modal.desktop.svelte`, and the viewer's test and fixture.
- No route, table, URL, remote function, `manifest.id` or copy changes, so tabs already open are not affected by the deploy.
