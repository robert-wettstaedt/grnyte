# Tasks

Every rule in a plain `.ts` file gets its test first, seen red.

## 1. One reader for both apps

- [x] 1.1 `packages/shared/src/queue/refusals.ts` (create): `readRefusals(db, entries)`. Test first, in
      `refusals.server.test.ts` on a real database file, with entries of its own: a dependent goes under its root, and stands alone when
      it was stored after the root was settled; a row that names itself as `cause` is a root without dependents; a kept create counts its dependents and joins the texts; an edit group carries every edit's args
      and the newest as its own; the href goes once the subject has left the device.
- [x] 1.2 `apps/web/src/lib/sync/powersync/db/db.svelte.ts` (modify): `watchRefusals` calls it, and its own grouping
      goes. Verify: `db.svelte.test.ts` passes unchanged.

## 2. The texts

- [x] 2.1 `apps/native/src/sync/refusal.ts` (modify): `refusalLines(refusal)`. Test first: a key in JSON with
      parameters, a bare key, a plain sentence, no message; one and several dependents, none for zero; the gone subject of an
      edit; an unknown subject. No new message key: all exist in `en.json` and `de.json`.

## 3. The notice

- [x] 3.1 `apps/native/src/ui/toast/ToastHost.tsx` (modify): `children` above the toasts. Verify: 4.1.
- [x] 3.2 `apps/native/src/ui/refusals/RefusalCard.tsx` (create) with a story per state: dismiss, edit, create with
      dependents, comment with words, long texts.
- [x] 3.3 `apps/native/src/ui/refusals/refusals.tsx` (create): reads, discards with Undo, dismisses, shares, and is
      away while the keyboard or the share sheet is open. Verify: 4.1.
  - Apply note: only the cards go away, never the component that holds the discarded ids. A share that fails, or an app that
    comes back to the front, ends "sharing" too.
- [x] 3.4 `apps/native/src/app/_layout.tsx` (modify): the notice in `ToastHost`; delete `apps/native/src/temp/refusals/`.
      Verify: nothing names that folder.
- [x] 3.5 What `src/ui/` holds: `apps/native/src/ui/README.md` and the layout list in `apps/native/AGENTS.md` (modify), and the
      closed list of custom overlays in `add-native-app`'s `native-look` spec. Verify: each names the notice.

## 4. Checks

- [x] 4.1 On the iPhone simulator, light and dark, with rows written into `write_outcomes`: the notice over a tab and
      over a sheet, Discard and its Undo, Dismiss, Share with Copy in reach, several at once, with the keyboard open, landscape,
      the largest text, the accessibility tree.
- [x] 4.2 The sweep over the touched paths: prettier, eslint, the tests of `packages/shared`, `apps/native` and the
      web's `db.svelte.test.ts`, typecheck of all three, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.3 The differences from the web's notice, each as fixed, on purpose or open, in the pull request. The follow-up issue #1475 under
      #1155 for what stays: Open and save again, Copy to the clipboard, the words of `queued_fieldChanged`.

## Discovered

- [later] #1429, which stays open for it: the notice on Android, a tablet and a foldable, with VoiceOver and TalkBack switched on. The
  Android phone and every simulator but one were taken, and there was no room for an emulator or a build.
- [later] #1429: with a sheet open, iOS leaves the overlay, toasts included, out of the accessibility tree. The notice stays until it is
  answered, so it can be reached once the sheet is closed. Check it with VoiceOver switched on, and whether it is still announced.
- [later] #1429: a write the server really refuses, in the foreground and in the background, and the web's notice in a browser at
  375x667 and 1280x800. The local stack was down. The web's markup is unchanged; its tests cover the data.
