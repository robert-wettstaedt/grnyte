# Proposal

## Why

A climber who logs an ascent offline cannot correct it until it uploads: the row offers only delete. Areas, blocks and routes made offline can be edited at once, each edit queued behind its create, and ascents were left out of that rule.

## What Changes

- An ascent that has not uploaded yet offers Edit beside delete. The edit is queued behind its create, under the ascent's device id, and still says it is waiting to upload. It still has no link to an ascent page of its own.
- The existing ascent edit form opens for such an ascent. Until the ascent has uploaded, online or offline, it says photos and videos are available once it is uploaded and takes none, as a route made offline does. The waiting row's line drops "you can change it once it's uploaded".
- The server folds the edit into the ascent's creation: one activity entry, no "ascent edited" notice to the climber. A mention added in the notes still notifies.
- A refused ascent create keeps the writes queued behind it, like a refused area, block or route create: one notice that names it and counts them, Open fills the add form with what the create sent, saving sends it again under the same device id and then its dependents in order, Discard drops the group with Undo, Copy offers the create's notes and then each edit's notes.
- The spec names ascents where a refused edit refuses later edits of the same row; the app already behaves so.

No URL, remote function export or `manifest.id` changes. `/ascents/[id]/edit` accepts a device id as well as a serial; a tab loaded before the deploy never shows Edit on a waiting row, so it never opens one. The `ascents.update` mutator already accepts a device uuid, so no mutator args change.

## Non-goals

- Photos and videos on an ascent that has not uploaded (they wait for the attachment queue).
- An ascent page of its own for a waiting row.
- Changing how a refused comment group behaves.
- Any server or schema change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/offline-writes`: "A row waiting to upload cannot be edited or deleted" lets an ascent made offline be edited, queued behind its create; "Writes that depend on a refused create are refused with it" names ascents in the edit chain and in the kept-group exception; "A refused create can be saved again with its dependents" covers ascents.

## Impact

- Entity module `src/lib/entities/ascent/`: `AscentRow.svelte` (Edit on a waiting row), `queue.ts` (the create keeps its group and offers its notes), `dto.ts`, `editSeed.ts` and `AscentFormFields.svelte` (the form names a waiting ascent by its device uuid; `MediaGrid` waits for upload).
- Copy: `ascents_waitingToUpload` in `messages/en.json` and `messages/de.json`. `CONTEXT.md`'s kept-group sentence names ascents.
- Routes: `src/routes/(app)/ascents/[id]/edit/` (device id), `src/routes/(app)/routes/[id]/ascents/add/` (reopen a kept group).
- Shared queue code: `src/lib/powersync/subject.ts`, `src/lib/components/WriteOutcomes/kept.ts`, only if the ascent create needs a variant of `createEntry` or `reopenCreate`.
- Tables: `ascents` on the device only. No server table, schema or mutator change.
- Native app: none yet; the mutator name and args stay as they are.
