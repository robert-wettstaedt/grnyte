# Tasks

Paths are under `apps/native/` unless they start with `packages/` or `apps/web/`. "Decision 30" is `add-native-app`'s
design decision 30. Every task that names a test writes it first and sees it fail before the code exists.

## 1. Subtract first

- [x] 1.1 Move the chain out of the PWA's `Markdown/index.ts` into `packages/shared/src/markdown/processor.ts`, with
      `remark-parse` and `remark-gfm`; the PWA keeps only the HTML step. Test first: an unsafe link leaves the shared
      chain as plain strong text. Verify: `markdown.test.ts` passes unchanged.
- [x] 1.2 Move the rule for a reference without a row out of `references.svelte.ts` into
      `packages/shared/src/markdown/unresolved.ts`. Test first: the three answers.
- [x] 1.3 A badge carries its grade's id in the tree, so the app reads no colour out of a style string.
- [x] 1.4 `remark-safe-urls.ts` turns a link or image written by reference into a plain one, so the URL it checks is the
      one that is drawn. Test first: the title is kept and no reference node is left.
- [x] 1.5 `remark-limit-depth.ts`: text nested deeper than 16 levels becomes its words, before anything walks the tree.
      Test first: 20,000 markers of each kind.

## 2. App rules

- [x] 2.1 `src/markdown/references.ts`: the names of the referenced rows in one statement, and each type's answer from
      its stream's status. Test first, on a real PowerSync file: a found id gives its name (a nameless block its
      position), a missing id nothing while loading, "not found" once answered, "unavailable" on a device that never
      synced.
- [x] 2.2 `src/markdown/tree.ts`: the transformed tree, footnotes numbered and
      collected. Test first over the prototype's samples: the text and links equal the HTML the PWA makes.
- [x] 2.3 `src/markdown/links.ts`: where a link leads. Test first: an entity path and grnyte's own origin open in the
      app, https, mail and phone links outside, everything else nowhere.

## 3. App components

- [x] 3.1 `MarkdownText.tsx` with a story per element, in both appearances, and the one-line preview.
- [x] 3.2 `Markdown.tsx`: names and grades from the device, then 3.1. Story on a local database.
- [x] 3.3 `CollapsibleMarkdown.tsx`: clamps a long description behind "Show more", as the PWA's.

## 4. Verification

- [x] 4.1 The sweep from `AGENTS.md` over the touched paths.
- [x] 4.2 PWA pages with a description driven at 375x667 and 1280x800.
- [x] 4.3 `/grnyte-verify-native` on an iOS simulator and an Android phone.
- [x] 4.4 Every difference from the PWA listed as fixed, on purpose or open in the pull request.
