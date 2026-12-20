# @grnyte/shared

Framework-free TypeScript shared by the web app and the native app. Raw `.ts`, no build step: each consumer
transpiles it.

- Import nothing from `$app`, `$env` or `$lib`, nor Svelte, Paraglide or a platform SDK. PowerSync comes from
  `@powersync/common` only, never `@powersync/web` or a native SDK.
- Import the package's own files through `#` subpaths (`#powersync/rows`), never relative paths: they break on
  every move. Consumers import `@grnyte/shared/<domain>/<module>`.
- A folder holds at most 7 modules; group further by domain before adding an eighth.
- Tests sit beside their module (`*.test.ts`) and run in the `shared` Vitest project, from this folder:
  `npx vitest run`. `npx tsc -p .` typechecks.
