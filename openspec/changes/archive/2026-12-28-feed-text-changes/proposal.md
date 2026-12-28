# Show changed texts in the native feed

## Why

"Show changes" in the app's feed leaves out a changed description or note. An edit that changed nothing else has no "Show changes" at all, while the web shows both.

## What Changes

- The sheet lists a changed description or note: its label, and below it the text over the whole width, with the words that went struck through and the words that came on a violet ground.
- A long text shows only the places that changed, each with a few words around it, and "…" for what is left out. A short one shows in full.
- A text that was added shows as "Not set", an arrow and the text. One that was removed is struck through, then an arrow and "Not set". One that was rewritten shows the old text struck through and the new one below it.
- An edit that changed only a text now has the "Show changes" row.
- "Rewritten" means that less than a third of the shorter text is in the other. A text that was only extended or only cut is not rewritten. Compared word by word, such a text is a jumble of fragments.
- The comparison gives up on very large edits (more than about 250 replaced words), in the app and on the web, because its time grows with the square of the edit. Both texts then show whole.

## Non-goals

- Positions: #1748. Topos: #1749. Both stay out of the list until then.
- The web's look. It already shows both texts whole where there is no comparison, and now does so for a very large edit too. A rewritten text of ordinary length stays word by word there.
- Names in place of a raw reference such as `!route:501!`, and rendered Markdown.
- A button that shows a shortened text in full: the text stands on the page of the place.

## Capabilities

None: the feed has no spec, and earlier feed changes did the same (`skip_specs`).

## Impact

- `apps/native/src/feed/change/`: a new folder `text/`, and `changed.ts`, `ChangeRow.tsx`, `ChangesSheet.tsx`.
- `packages/shared/src/entities/feed/event/change/change.ts`: a limit for the comparison. A comment in the web's `ProseDiff.svelte` says when both texts show whole.
- No new message, and no change to the server, the sync, the queue, a URL or a remote function. Nothing is client-breaking.
