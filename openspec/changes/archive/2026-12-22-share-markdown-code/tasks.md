# Tasks

## 1. Subtract first

- [x] 1.1 Replace `toReversed` in `remark-grades` with a copy and `reverse`, so the library keeps its ES2022 lib; drop the plugin from the `vite.config.ts` browser-target comment
- [x] 1.2 After the move, drop from `apps/web/package.json` every mdast dependency the PWA no longer imports itself

## 2. Move, test first

- [x] 2.1 Move `remark-references.test.ts` to `packages/shared/src/markdown/` and add a test that a tombstone and an unavailable reference render the label the caller passed. Red: the module is missing
- [x] 2.2 Move the four plugins to `packages/shared/src/markdown/`, with the library's own reference type, grade shape, `#theme/colors` and a `labels` option. Add `btoa`, `atob`, `TextEncoder` and `TextDecoder` to `globals.d.ts`. Green: 2.1. Red again: swap the two labels
- [x] 2.3 Point every PWA importer at `@grnyte/shared/markdown/*` and pass the Paraglide labels from `index.ts` and `enrich.server.ts`. The handler coverage test stays in the PWA and reads the plugin source from the library
- [x] 2.4 `markdown.test.ts` passes unchanged apart from its import path

## 3. Verify

- [x] 3.1 prettier, eslint, vitest (`shared`, web `browser` and `server` for the touched files), both typechecks, `lint:unused`, `lint:duplication`, `lint:health`
- [x] 3.2 Drive a PWA page that renders a description with a reference at 375x667 and 1280x800. Driven with a deleted target; a found target and a grade badge are covered by the tests only
