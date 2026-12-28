# Design

## Context

`changeViews` (`packages/shared/src/entities/feed/event/change/change.ts`) turns a changed text into `before`, `after` and `segments`, through `proseDiff`: `diffWords`, or `onePart` where the edit is too large for it. `diffWords` cuts a token at its signs, so `!routes:501!` against `!routes:502!` marks only the number.

The web compares while it builds a card, for every card (`apps/web/src/lib/entities/feed/event/card/card.ts`), and shows the result in `ProseDiff.svelte` once the reader opens the text. The app compares in the open sheet: `ChangeRow` calls `changeOf`, `text/runs.ts` shortens the result and says it, `text/ChangedText.tsx` draws it.

Both apps have a read of names from the synced streams already: `markdownReferences` on the web, and in the app `NAMES_SQL` with `nameReferences`, used by `NamedMarkdown`. There is no write, no server read and no schema change.

## Checked before building by hand

| Option                                              | Result                                                                                                                                         |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Names into the text first, then `diffWords`         | Not used: two names that share a word are cut again, two targets with one name show no change, and the web would need the names for every card |
| `intlSegmenter` of `diffWords`                      | Not used: it takes only a segmenter of the language, and that cuts at the signs too                                                            |
| `diffArrays` with pieces of our own                 | Not used: it loses how `diffWords` treats the spaces around a word                                                                             |
| One private character per reference while comparing | Used: `diffWords` and `onePart` both take any single sign as a piece of its own. Tried on swapped, added, removed and glued references         |
| `enrichMarkdownWithReferences`, `nameReferences`    | Not used for the text: they write Markdown for the renderer. The read below them is shared                                                     |
| `unresolvedReferences`, `ReferenceLabels`           | Used: which text stands for a missing name                                                                                                     |

## Decisions

1. **Compare by target, name afterwards.** In `proseDiff` each reference becomes one character of Unicode's private plane 15 before the comparison, the same character for the same target (type in any case, and number), and becomes its token again in the segments. This covers `diffWords` and `onePart`. `ChangeView` keeps its shape: a segment holds whole tokens. So the comparison needs no names, the web's feed reads none for a closed card, and two targets with one name still differ. The issue expected the names to be needed first, because the tokens are cut by then. With whole tokens they are not.
2. **One function for a name in plain text.** `referencesAsText(text, references, labels)` in `packages/shared/src/markdown/remark-references.ts` replaces each token by the name (with `@` for a person), by the label for a missing or unavailable target, or by "…" where `references` has no entry, which is what both reads answer while a name is on its way.
3. **The web names in `ProseDiff.svelte`.** It takes `markdownReferences` over the ids of both texts and passes each segment, `before` and `after` through `referencesAsText` with `referenceLabels`. The component exists only in an open card, so a closed card reads no names. The read starts with the card, one press before the text opens, so the names are normally there when it does. "Compare n characters" keeps counting the stored text.
4. **The app names after shortening.** `runs.ts` works on the tokens as today, and names its result last. So a cut can never go through a name, and what the sheet marks does not depend on whether a name has arrived. `runsOf` is replaced by `textOf(change, references)`, which answers `{ after, before, runs }`, named. `ChangedText` draws that and `spokenText` says it. In `isRewritten` a reference counts as one letter, or a swapped one in a short sentence would weigh as much as twelve letters and leave no marks.
5. **The app's read is one component.** `NamedMarkdown` becomes `WithReferences` (`apps/native/src/markdown/names/WithReferences.tsx`): it keeps the status, the answers and the query, and hands the `MarkdownReference[]` to its child, a function. `Markdown.tsx` draws `MarkdownText` in it, so `NamedMarkdown.tsx` and its story go; `Markdown.stories.tsx` shows the same states. `nameReferences(markdown, references)` takes that list, and `referencesOf(ids, rows, answers)` makes it. The labels in `markdown/text/tree.ts` move to `markdown/names/labels.ts`, for both users. A component and not a hook, because a hook would need one more component per user to run no query where nothing is named, and `change/` is full.
6. **A row without references runs no query,** as in `Markdown.tsx` today: `namesNothing(ids)` in `names/references.ts` is its check, now for both. `ChangesSheet` draws `ChangeRow` in `WithReferences` for a line whose texts hold a reference, and plain for all others. `WithReferences` draws nothing itself, so it joins the list `NO_LOOK` in `apps/native/src/stories.test.ts`.

## Removed first, and tested where

Removed: `NamedMarkdown.tsx` with its story, `runsOf` as an export, and the note in `proseDiff` that names this step.

The tests sit at `changeViews` (whole tokens), `referencesAsText` (what stands for each kind), `textOf` and `spokenText` (what the app shows and says) and the rendered `ProseDiff` (no token on the web). They do not cover the look, which the stories and the screenshots do.

## What the person sees change

| Change                                         | How it moves                                                                                           | Reduced motion |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------- |
| "…" becomes a name once the device has read it | At once. The read is local and ends while the sheet still slides in, and moving words are hard to read | The same       |
| A sync brings a name, or renames a target      | At once: rare, and the reader did not cause it                                                         | The same       |

The rest of the sheet and the web's open and close move as today.

## Risks

- A stored text could hold a character of plane 15 or 16 itself. It is hidden like a reference, so it never comes back as one and hides no edit.
- "Route not found" stands among the words of the text without a look of its own. Elsewhere it is muted, but a changed text uses muted for what went. The owner sees it in the first screenshots.
- A merge changes the references in stored texts to the target that stays, but not in the history. An old edit then says "Route not found" where the description names the target that stayed. That is intended: the history is what was written.
