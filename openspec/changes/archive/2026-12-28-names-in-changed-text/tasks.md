# Tasks

## 1. Shared

- [x] 1.1 Test first in `packages/shared/src/entities/feed/event/change/change.test.ts`, one case at a time: a swapped route, a route swapped for a block, an added and a removed reference, the same target in another case is no change, and a reference inside a part that `onePart` finds. Every segment holds whole tokens. Seen red, then change `proseDiff` in `change.ts` and its comment.
- [x] 1.2 Test first in `packages/shared/src/markdown/remark-references.test.ts`: `referencesAsText` gives a name, a person with `@`, both labels, "…" for one without an entry, and leaves Markdown signs alone. Seen red, then add it to `remark-references.ts`.

## 2. App

- [x] 2.1 Refactor in `apps/native/src/markdown/`: create `names/WithReferences.tsx` from `names/NamedMarkdown.tsx` and delete that with its story, create `names/labels.ts`, split `nameReferences` in `names/references.ts` and add `namesNothing` there, and let `Markdown.tsx` and `text/tree.ts` use them. `src/stories.test.ts` lists the new component. `names/references.test.ts` calls the split functions and keeps what it expects. That file, `text/tree.test.ts`, `src/stories.test.ts` and the typecheck of `apps/native` pass.
- [x] 2.2 Test first in `apps/native/src/feed/change/text/runs.test.ts`: a swapped reference with two names that share a word, and with one name, shows both whole; a cut keeps a name whole; a short sentence with a swapped reference is marked and not shown twice; what is said holds the names. Seen red, then `textOf` in `text/runs.ts`, with `spokenText`, `ChangedText.tsx`, its story and `ChangeRow.tsx` (`references`, empty by default) on its result. The typecheck passes.
- [x] 2.3 `ChangesSheet.tsx` draws a line that names something in `WithReferences`. `src/stories.test.ts` and the typecheck pass.
- [x] 2.4 Add stories: `ChangedText.stories.tsx` with a found, a swapped, a deleted and an unavailable reference, and `ChangesRow.stories.tsx` with one read from a database. Show the owner a first screenshot of iPhone and Android.
- [x] 2.5 Update the `src/feed/` paragraph in `apps/native/AGENTS.md`.

## 3. Web

- [x] 3.1 Test first: create `apps/web/src/lib/entities/feed/event/change/ProseDiff.svelte.test.ts` with `markdownReferences` mocked: an opened text shows names in segments and in a text without a comparison, and no token. Seen red, then change `ProseDiff.svelte`.

## 4. Verification

- [x] 4.1 Prettier, eslint, the shared, native and web tests of the touched folders and `apps/native/src/stories.test.ts`, typecheck of all three, `lint:unused`, `lint:duplication`, `lint:health`.
- [x] 4.2 `/grnyte-verify-native` on iPhone and Android: both themes, both languages, largest text, screen reader, a recording of a sheet that opens with names, with reduced motion too.
- [x] 4.3 `/grnyte-verify`: the web's change list at 375x667 and 1280x800, with a swapped, a deleted and an added reference (the unavailable one in the tests). Nothing moves once the text is open.
