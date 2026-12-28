# @grnyte/shared

Framework-free TypeScript shared by the web app and the native app. Raw `.ts`, no build step: each consumer
transpiles it.

- Import nothing from `$app`, `$env` or `$lib`, nor Svelte, Paraglide or a platform SDK. PowerSync comes from
  `@powersync/common` only, never `@powersync/web` or a native SDK.
- The only web globals are the ones `src/globals.d.ts` declares, with the members in use. Anything else a browser
  has and React Native lacks (`DOMParser`) is the consumer's to pass in.
- Import zod from `#forms/zod`, never from the package: it is `zod/mini` plus the English messages mini leaves out.
- What belongs to one entity sits in `src/entities/<domain>/<name>/`, as in the web app: `schema.ts` for the zod schemas
  of its writes, `queue.ts` for its queue entries, `permissions.ts` for who may change it. `queue/queueable.ts` lists the
  entries both apps queue. Read `apps/web/.claude/rules/write-queue.md` before changing one.
- The feed's rules live in `entities/feed/event`: grouping, the sentence catalogue, the card and what an edit
  changed. They return message keys. Grouping and the card are generic over the entity (`CardEntity` in `item.ts`):
  each app passes its own type and gets it back. `changeViews` reads `ChangeEntity` and `ChangeTopo` instead.
- The message catalogue lives here (`messages/`, `project.inlang/`), but each app compiles its own Paraglide runtime from
  it. A module that needs a translated string, the locale or the unit system takes it as an argument.
- Import the package's own files through `#` subpaths (`#powersync/rows`), never relative paths: they break on
  every move. Consumers import `@grnyte/shared/<domain>/<module>`.
- A folder holds at most 7 modules; group further by domain before adding an eighth.
- Tests sit beside their module (`*.test.ts`) and run in the `shared` Vitest project, from this folder:
  `npx vitest run`. `npm run check` typechecks the library and its tests apart, so no DOM type reaches the library.
