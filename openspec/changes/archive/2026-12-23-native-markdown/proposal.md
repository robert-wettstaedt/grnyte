# Native Markdown

## Why

The app's content screens show descriptions, notes and comments that people write in Markdown. They must read as they
do in the PWA, and a link somebody else wrote must be no more able to do harm.

## What changes

- `@grnyte/shared/markdown/processor` holds the parse and transform chain (GFM, references, grade badges, safe URLs)
  that the PWA builds today, and a new limit on how deep text may nest. The PWA adds its HTML step to it; the app stops at the tree. One chain, so the URL guard
  cannot be left out of one of them.
- `@grnyte/shared/markdown/unresolved` holds the rule for a reference without a row: nothing while rows may still come,
  "not found" once answered, "unavailable" otherwise. The PWA's resolver calls it.
- The app gets `src/markdown/`: a reader of the referenced names over PowerSync, the tree with its footnotes
  numbered, a renderer in React Native text and views, the one-line preview, and the collapsing description.

The plan is `add-native-app`, design decision 30, and its requirement "Descriptions render like the PWA's". This change
adds no requirement of its own, so it carries no spec.

## Non-goals

- No screen shows it yet: areas, blocks, routes, ascents and comments bring it with their own issues.
- No editor (#1319), and no language or theme switch (their own issues bring both).
- No URL, remote export or `manifest.id` changes; the PWA renders as before, except that text nested deeper than 16
  levels (a list from its eighth) becomes plain words.
