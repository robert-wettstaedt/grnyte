## Why

The native app renders descriptions with the PWA's remark plugins (`add-native-app` design decision 30, task 10.6).
They live in the web app and import `$lib`, so the app cannot reach them. Issue 1327, shared-library half only: the
app's resolver and renderer follow once `apps/native` exists.

## What Changes

- The four remark plugins (`remark-references`, `remark-grades`, `remark-safe-urls`, `remark-disable-links`) and the
  pure reference helpers in `remark-references` (`getReferences`, `enrichMarkdownWithReferences`, the payload markers)
  move to `packages/shared/src/markdown/`. The PWA imports them from `@grnyte/shared/markdown/*`.
- `remarkReferences` takes the "not found" and "unavailable" labels as an option, since the library holds no
  Paraglide runtime. The PWA passes its messages.
- The library names its own reference type and grade shape in place of the `$lib` types.
- No rendered output changes.

## Capabilities

### New Capabilities

### Modified Capabilities

## Impact

- `packages/shared/package.json` gains `./markdown/*` and the mdast dependencies; the lockfile follows.
- `apps/web` keeps the HTML pipeline (`index.ts`, `enrich.server.ts`), the Svelte resolver and the handler coverage test.
