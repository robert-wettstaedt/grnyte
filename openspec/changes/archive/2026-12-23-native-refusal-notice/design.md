# Design

## How it works today

- The uploader keeps each refused write in `write_outcomes` (local table) with its args, message and `cause`, the id
  of the write whose refusal refused it.
- The web reads them in `watchRefusals` (`apps/web/src/lib/sync/powersync/db/db.svelte.ts`): one `Refusal` per root,
  with the dependents counted, the texts joined, the form to reopen (`href`) and an edit group's args (`writes`).
  `WriteOutcomes.svelte` draws them and `discardRefusal` hides one behind an Undo toast.
- The app's temporary card runs a query of its own for the roots and knows none of the rest.
- `apps/native/src/sync/refusal.ts` words a subject (`subjectLine`), and `apps/native/src/auth/message.ts` words a
  message key with its parameters, one/other counts included (`message`).

## Decisions

1. **One reader for both apps.** `readRefusals(db, entries)` in a new `packages/shared/src/queue/refusals.ts` holds what the
   body of `watchRefusals` does now, up to the web's own wording of names (`namedSubject`), which stays in the web.
   A row that names itself as `cause` counts as a root and not as its own dependent, as in the temporary card's query. It returns `Refusal[]`, oldest first. The web calls it with its `queueable`, the app with `sharedQueueable`.
2. **The notice stands in the toasts' column.** `ToastHost` gets `children`, drawn above the toasts. So the notice is
   over sheets on iOS, clear of the tab bar, and never under an Undo toast. At the top it would
   cover the header with its back button and the status pill; the web pushes the page down instead, which a floating
   overlay cannot.
3. **It looks like a failure toast**: `ToastSurface`, `useToastColors`, the `alert-triangle` icon, the toast's text
   sizes and 48 dp buttons. No new colours.
   **It is away while the keyboard is open**, and comes back when it closes: lifted with the toasts it would leave no
   room for the field someone types in, and none at all in landscape. **It is away while the share sheet is open**, which the
   iOS overlay would otherwise lie over.
   `native-look` lists the custom overlays the app may have, so the notice is added to that list in `add-native-app`. No
   system control fits: an `Alert` blocks the app until it is answered, and a Material snackbar holds one action.
4. **Several notices scroll.** They are listed oldest first in a scroll view at most half the window high, which also
   holds one notice in landscape or at twice the text size.
5. **What it says**, in this order: the subject line, or "A change from this device wasn't saved" when the subject is
   unknown; the reason; for an edit whose subject is gone, `queued_subjectGone`; for a kept create with dependents,
   `queued_dependents`. A key the catalogue does not hold shows as sent, as on the web, because the server may answer a
   plain sentence. No message at all shows `error_generic_title`. `queued_fieldChanged` says "Open it to check your change", which
   the notice cannot offer yet. It stays as it is: only an edit is refused with it, no native screen queues an edit before the
   ascent form exists, and that form brings Open.
6. **What it offers.** `writes` or `dependents` set: Discard, with the web's labels, toast and 8 s. Otherwise Dismiss, which calls
   `settle`. `text` set: Share, on every such refusal, because there is no Open yet to carry the words. The web
   offers Copy only where Open cannot. Sharing does not dismiss.
   It closes the notice's own open Undo toasts, which would lie over the share sheet's Copy: their discards are then final.
7. **Discarded ids live in the notice's component.** The toaster drops its toasts without `onClose` when the account
   leaves, so the refusal of an open Undo stays stored and shows again at the next start.
8. **Reading again.** On a change of `write_outcomes`, and after each checkpoint (`lastSyncedAt`), since one may have
   taken the subject off the device.
   Only the newest read counts: a slower older one could bring a dismissed notice back.
9. **Screen readers.** The notices that came are announced together, because several announcements at once cut each other
   off. One that leaves or changes reads nothing out: the Undo toast speaks then.
   The notice comes before the toasts in reading order.

## Files

- `packages/shared/src/queue/refusals.ts` (create): `readRefusals`. It parses the stored conflicts itself: `parseConflicts` is
  the web's.
- `apps/web/src/lib/sync/powersync/db/db.svelte.ts` (modify): `watchRefusals` calls it.
- `apps/native/src/sync/refusal.ts` (modify): `refusalLines(refusal)`, the texts of decision 5, plain and tested.
- `apps/native/src/ui/toast/ToastHost.tsx` (modify): `children`.
- `apps/native/src/ui/refusals/RefusalCard.tsx` with stories (create): one notice, from props.
- `apps/native/src/ui/refusals/refusals.tsx` (create): reads, holds the discarded ids, draws the cards. Lower case
  like `ui/pill/upload.tsx`: it needs the account's database, so it has no story.
- `apps/native/src/app/_layout.tsx` (modify), `apps/native/src/temp/refusals/` (delete), `apps/native/src/ui/README.md` and
  `apps/native/AGENTS.md` (modify: what `src/ui/` holds).
- `openspec/changes/add-native-app/specs/interface/native-look/spec.md` (modify): the list of custom overlays.

## Risks

- The notice covers the bottom of a screen until someone answers it. That is the specified behaviour (shown until
  dismissed); the height limit bounds it.
