# Tasks

## 1. Shared

- [x] 1.1 Test first in `packages/shared/src/entities/feed/event/change/change.test.ts`: two texts of 600 different words have no `segments` and keep both sides, and one changed word in a text of 600 words still has them. Seen red, then pass `maxEditLength` in `proseDiff` (`change.ts`) and correct the comments there and in the web's `ProseDiff.svelte`.

## 2. The rules in the app

- [x] 2.1 Test first in `apps/native/src/feed/change/changed.test.ts`: a route whose description changed is listed, positions and topos still are not. Seen red. Then change `changed.ts`: `Changed.lines`, `changeOf`, `prose` out of `UNLISTED`. The other cases of the file and `apps/native/src/feed/data/wishes.test.ts` keep what they expect, read through the lines. `values.ts`, `ChangeRow.tsx` and `ChangesSheet.tsx` (maps the lines) take the new types in the same step.
- [x] 2.2 Test first: create `apps/native/src/feed/change/text/runs.test.ts`, one case at a time: a short text stays whole; a rewritten text of 20 words has no runs; a short text that was extended and a long one that was cut keep theirs; a long unchanged run is cut at the start, in the middle and at the end, between words; a text without a change stays whole; a removed and an added word do not touch; what is said for two sides, for an added, a removed and a rewritten text. Then create `text/runs.ts`.

## 3. The look

- [x] 3.1 Create `text/ChangedText.tsx` with `ChangedText.stories.tsx`: a short text, a long one, an added, a removed and a rewritten one, and a text with paragraphs. `npm run check -w @grnyte/native` passes.
- [x] 3.2 Change `ChangeRow.tsx`: it draws `ChangedText` for a text. `ChangesRow.stories.tsx` gets a story with a text among short values and two places. `npm run check -w @grnyte/native` passes.
- [x] 3.3 Show the owner a first screenshot of iPhone and Android.
- [x] 3.4 Update the `src/feed/` paragraph in `apps/native/AGENTS.md`.

## 4. Verification

- [x] 4.1 Prettier, eslint, the shared, native and web feed tests, typecheck of all three, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.2 `/grnyte-verify-native` on iPhone and Android, a text edit first: both themes, both languages, landscape, tablet, foldable, smallest and largest text, screen reader. Time the comparison of two different texts of 250 and of 800 words on the phone. Recordings of the motion table in `design.md`, with reduced motion too. The web's list is looked at once with a text over the limit.

Seen in 4.2: on the phone, in a development build, comparing an edit inside 300 words takes 7 ms, 250 new words 150 ms, and 800 new words 300 ms until it gives up. The sheet slides in with reduced motion too: that is the system's own sheet, unchanged here.
