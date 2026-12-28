# Proposal

## Why

On a phone, the media viewer opened from a thumbnail in the activity calendar's day sheet appears behind that sheet. None of its buttons can be pressed, and one Escape closes the viewer and the sheet together.

`MediaViewer.svelte` is fixed at `z-50`, below the day sheet at 61 and its scrim at 60. `ProfileView.svelte` renders the viewer outside the day sheet's `Modal`, so the viewer cannot read the sheet's depth from context the way `Dialog.svelte` does.

Focus is also lost when the viewer closes: on a phone it ends on `body`. The same happens on a route page, where no sheet is involved.

## What Changes

- On a phone, an open `Modal` announces itself in `Modal/layout/depth.ts`, and `MediaViewer.svelte` asks for the top one when it opens. With a sheet there, the viewer stacks above it and holds it open for as long as the viewer is there. Otherwise it stays at `z-50`.
- The viewer's level is one below `scrimLevel(depth)`. What opens from the viewer (Share, Source, the delete step) takes `scrimLevel(depth)` itself, so it stays above the viewer.
- `Modal.mobile.svelte` also raises a sheet without a scrim when it is opened from another one. The viewer's playback speed is such a sheet, and would otherwise open behind the viewer.
- `MediaLightbox.svelte` gives focus back with `returnFocus`, the helper `Dialog.svelte` uses, when the viewer goes and again when `?media` leaves the address. This applies on every page that opens the viewer. The viewer cannot do it itself: deleting its file unmounts it before the app goes back in history, and that navigation drops focus again.

Desktop panels are not announced. The day's panel is at the viewer's own level and before it in the page, so the viewer already covers it, and Share, playback speed and the tooltips have fixed levels just above `z-50` there.

One consequence: the viewer's delete step, when the viewer is over a sheet, closes on a press beside its card. That is what `interface/confirmations` asks for. In a viewer opened from a page it stays open on that press, as today.

Alternatives not taken:

- **Render the lightbox inside the day sheet**, so the viewer reads the sheet from context. Built and reviewed first. On desktop it raised the viewer above its own Share popover and tooltips, and leaving through a link in the viewer closed the sheet and swapped in a second viewer until the next page had loaded.
- **A fixed higher level for the viewer.** Share and the delete step would then need their own, and one Escape would still close the sheet too.

## Capabilities

### New Capabilities

- `media/viewer`: where the media viewer stacks, what closing it leaves open, and where focus goes.

### Modified Capabilities

None.

## Non-goals

- Escape in the viewer's Share or Source sheet, which on a phone closes the viewer too, on every page (#1745).
- The desktop day panel, which keeps keyboard focus while the viewer is above it (#1746).
- The activity log on area, block and route pages. It holds the events about that one record, and a photo's event is about the file or its ascent, so its cards show no thumbnails.
- The native app.

## Impact

- Code: `Modal.svelte`, `Modal.mobile.svelte` and `layout/depth.ts` in `apps/web/src/lib/components/overlay/Modal/`, `MediaViewer.svelte` and `MediaLightbox.svelte`, and their tests. `ProfileView.svelte` does not change.
- On desktop only the focus return is new.
- With a mouse in a window narrower than 768 pixels, the tooltips of a viewer over a sheet are behind it. The buttons have labels for assistive technology, and phones have no hover.
- The viewer reads its level once, when it opens. If the window crosses 768 pixels while the viewer is over a day, the level is that of the old width until the viewer is opened again.
- When the page takes the lightbox away together with the last photo, focus is not given back.
- No URL, remote function, table, mutator or copy changes, so tabs already open are not affected by the deploy.
