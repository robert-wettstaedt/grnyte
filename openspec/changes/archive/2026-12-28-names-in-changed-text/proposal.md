# Names in a changed text

## Why

A description or note can name an area, block, route or person with a token such as `!routes:501!`. Everywhere else both apps show the name. "Show changes" shows the token, and when the reference is what changed, the comparison cuts it into pieces: only the number is marked.

## What Changes

- A changed text shows the name where a reference stands, in the app's sheet and in the web's change list. Markdown signs stay as they were typed, because an edit can be only a sign.
- A reference counts as one piece: a swapped one shows the old name struck through and the new one marked, each whole, also when both have the same name or share a word.
- For a target that was deleted there is "Route not found", for one the device cannot know "Route unavailable offline", as in every other text. While a name is on its way there is "…". The other kinds have the same texts.
- A person shows with the @ sign, as everywhere else.
- The app's screen reader says the names too.

## Non-goals

- Rendering the Markdown of a changed text (bold, lists, links).
- Names that lead to their page. A name in a changed text is plain text.
- Another look for a name than for the words around it.
- Changed positions (#1748) and topo lines (#1749).
- The name a target had at the time of the edit. The history keeps the token, so an old edit shows today's name, and "not found" for a target that was merged into another.

## Capabilities

None: the feed has no spec, and earlier feed changes did the same (`skip_specs`).

## Impact

- `packages/shared`: the comparison, now in `entities/feed/event/change/prose.ts`, and one new function in `markdown/remark-references.ts`.
- `apps/native`: `src/feed/change/`, `src/markdown/` and the list of components without a story in `src/stories.test.ts`.
- `apps/web`: `ProseDiff.svelte` in `src/lib/entities/feed/event/change/`.
- No new message, no change to the server, the sync, a table, a URL or a remote function. Nothing is client-breaking.
