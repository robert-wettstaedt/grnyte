# Proposal

## Why

On desktop, the media viewer opened from the activity calendar's day panel does not get keyboard focus. Focus stays on the thumbnail in the panel behind the viewer, and Tab moves through that panel only. The viewer's buttons cannot be reached by keyboard, and because focus is in the panel, a screen reader is offered the panel. In the viewer's Share popover, pressing the "Public link" switch closes the popover before the link can be copied. Focus and Tab were seen with real key presses at 1280x800 in Chrome.

The day panel is a modal dialog with a focus trap: focus that leaves it is put back at once. The viewer has no trap of its own, so the panel's trap stays active under it.

## What Changes

- `MediaViewer.svelte` has its own focus trap when a modal desktop panel is open under it. The dialog library then pauses the panel's trap until the viewer closes. The viewer checks for an open modal dialog once, when it opens.
- Nothing else is needed for the popovers. The library counts a popover opened from inside a trap as inside it.
- `Dialog.svelte` always has a focus trap. Only the viewer's delete step changes: it is opened as not modal, which also turned its trap off, and Tab could then leave it for the viewer and not come back.
- `MediaViewer.svelte` and `Modal.desktop.svelte` give up the focus once they are gone from the page. When a dialog unmounts together with the one it was opened from, the library hands the focus back to the outer one, finds nothing to focus and throws, and the page stays hidden from screen readers. This would happen when a file is deleted in the viewer over a panel, and when the window gets narrow while a viewer is open that is rendered inside a panel, as in the log of a block or an area.
- The viewer's Report link is not reachable by Tab while it is held back invisibly.
- The comment above the viewer's `Dialog` says when the trap is on, and why not always.

The trap stays off everywhere else, as today. The phone sheets come from another library, and a trap would take focus from their fields.

Alternatives not taken:

- **A trap on every desktop page.** The trap is decided when the viewer opens. A phone turned from landscape to portrait goes from the desktop layout to the phone sheets, and the Source field could then not be typed in. Over a panel this cannot happen, because the viewer closes or is made anew when the layout changes.
- **No trap on the day panel.** Tab would then leave the panel for the page behind it.
- **Announcing desktop panels in `Modal/layout/depth.ts`,** as phone sheets are. That list decides how things stack, and desktop panels were left out of it on purpose.

## Non-goals

- Keyboard focus in the viewer opened from a page. It goes into the viewer there, but Tab can still leave it for the page behind, as before: #1777.
- Links that leave the viewer over the day panel ("View ascent", the uploader) fail. They did before this change: #1774.
- The delete step stays marked as hidden from screen readers while it is open. This is also so on a route page and is older than this change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `media/viewer`: adds that the viewer takes keyboard focus from the desktop panel it was opened from.

## Impact

- Code: `MediaViewer.svelte` in `apps/web/src/lib/entities/guidebook/file/media/viewer/` and the tests beside it, and `Dialog.svelte` and `Modal/Modal.desktop.svelte` in `apps/web/src/lib/components/overlay/`. The day panel in `ProfileView.svelte` is where the fault shows, and is not changed.
- On phones, only the delete step's trap is new.
- No route, table, URL, remote function, `manifest.id` or copy changes, so tabs already open are not affected by the deploy.
