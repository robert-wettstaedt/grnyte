# Tasks

Paths are under `apps/native/`. Every rule in a plain `.ts` file gets its test first, seen red. Nothing is
removed first: the app has no overlay code of its own, and `src/temp/refusals/` and `src/temp/update/` go with
their own issues.

Seams under test: the toaster (what is visible, for how long, what Undo does), the pill surface (what shows, when
it appears and goes), the upload count, the buttons a confirm step hands to the system, and the room the tab bar
takes. Layout, motion and announcements are seen on devices only.

## 1. Convention

- [x] 1.1 `src/ui/README.md` (create): where a platform difference lives. Verify: `AGENTS.md` links it.

## 2. Toast

- [x] 2.1 `src/ui/toast/toast.ts` (create): the toaster and `notifyUndo`. Test first: 3 at once and the next one
      waits; 5 s, 8 s for an error, an Undo stays; a running Undo holds its toast open and then closes it; a
      failed Undo reports; `onClose` says whether it was undone.
- [x] 2.2 `src/ui/toast/ToastCard.tsx`, `ToastHost.tsx` (create) with stories, in the signed-in layout, above modals and
      clear of the tab bar.

## 3. Confirm

- [x] 3.1 `src/ui/confirm/` (create): `confirm(…)`. Test first: the buttons per platform, the destructive style,
      Cancel and a dismissal answer nothing.

## 4. Status pill

- [x] 4.1 `src/ui/pill/pill.ts` (create): one surface's offers, holds, delay and linger. Test first: the cases of
      the web's `PillHost.svelte.test.ts` and `pill.svelte.test.ts` that apply.
- [x] 4.2 `src/ui/pill/StatusPill.tsx`, `PillHost.tsx`, `pillScreen.tsx` (create) with stories, around every screen of the tab
      stacks; the first sync holds it, a long upload counts in it.

## 5. On devices

- [x] 5.1 An Undo toast, a confirm step and a sample offer with an action, on iOS and Android, light and dark.
- [x] 5.2 The pill appears on a slow sync and not on a fast one.
- [x] 5.3 The sweep over the touched paths: prettier, eslint, tests, typecheck, `lint:unused`,
      `lint:duplication`, `lint:health`.

## Discovered

- [later] #1447: the confirm step on `@expo/ui`: the Material dialog on Android, the anchored choice on an iPhone.
- [later] #1267: the iOS toast clears a bottom tab bar on an iPhone only (`src/ui/toast/overlay.tsx` asks
  `Platform.isPad`); an iPad window of phone width has its bar at the bottom too.
- [later] #1439: stories with args crash the on-device Storybook, so the stories were checked in a plain gallery.
