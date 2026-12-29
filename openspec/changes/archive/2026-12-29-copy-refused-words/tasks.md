# Tasks

Native paths are under `apps/native/src/`.

## 1. The words

- [x] 1.1 Modify `WriteOutcomes.svelte.test.ts` in `apps/web`: the notice says "Someone else changed it before you." and nothing about opening. Verify: red.
- [x] 1.2 Modify `packages/shared/messages/en.json` and `de.json`: `queued_fieldChanged` without its second sentence, and `queued_copied` ("Copied", "Kopiert"). Verify: 1.1 is green.

## 2. The button

- [x] 2.1 Modify `ui/refusals/refusals.tsx`, `RefusalCard.tsx`, its stories and `ui/toast/ToastHost.stories.tsx`: remove Share, `onShare`, `useSharing`, the list of open Undo toasts and the `shortcut:` comment. Verify: typecheck, and `lint:unused`.
- [x] 2.2 Modify `ui/toast/ToastAction.tsx` and its stories: `done`, with the cross-fade and a story that shows it; the story of `CopyAction` switches it on a press. Verify: the story on both systems, with reduced motion too.
- [x] 2.3 Create `ui/refusals/CopyAction.tsx` with a story, and use it in `RefusalCard`. Verify: the stories of the card on both systems.

## 3. Check in the app

- [x] 3.1 A first look on iPhone and Android with every difference to the web app, shown to the maintainer before the review.
- [x] 3.2 On a throwaway stack: a refused edit whose place is gone and a refused ascent with an edit behind it, each copied and read back from the clipboard; an open Undo stays; the notice stays.
- [x] 3.3 A recording of Copy on both systems, with reduced motion too.
- [x] 3.4 Both systems: phone and tablet, portrait and landscape with a screenshot of each, dark, German, smallest and largest text, accessibility tree, VoiceOver's announcement and TalkBack. Android: phone only.
- [x] 3.5 Over the touched paths: prettier, eslint, the vitest projects, typecheck, `lint:unused`, `lint:duplication`, `lint:health`, and `expo export` for both systems. The web notice at 375x667 and 1280x800.

## 4. What stays open

- [x] 4.1 A follow-up issue for Open on refused edits of areas, blocks and routes, with what #1803 leaves for it, and a comment about refused comments on the issue that brings the native comment thread. Verify: #1475 links both, so it can close.

## Discovered

- [x] `[blocks-PR]` TalkBack says nothing after a copy on Android: `handoff/useCopy.ts` announces it there too, also for the coordinates of a parking spot.
