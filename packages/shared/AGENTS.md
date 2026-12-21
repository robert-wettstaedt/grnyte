# @grnyte/shared

Framework-free TypeScript shared by the web app and the native app. Raw `.ts`, no build step: each consumer
transpiles it.

- Import nothing from `$app`, `$env` or `$lib`, nor Svelte, Paraglide or a platform SDK. PowerSync comes from
  `@powersync/common` only, never `@powersync/web` or a native SDK.
- The only web global is `URL`, declared in `src/globals.d.ts` with the members in use. Anything else a browser has
  and React Native lacks (`DOMParser`) is the consumer's to pass in.
- The message catalogue lives here (`messages/`, `project.inlang/`), but each app compiles its own Paraglide runtime from
  it. A module that needs a translated string, the locale or the unit system takes it as an argument.
- Import the package's own files through `#` subpaths (`#powersync/rows`), never relative paths: they break on
  every move. Consumers import `@grnyte/shared/<domain>/<module>`.
- A folder holds at most 7 modules; group further by domain before adding an eighth.
- Tests sit beside their module (`*.test.ts`) and run in the `shared` Vitest project, from this folder:
  `npx vitest run`. `npm run check` typechecks the library and its tests apart, so no DOM type reaches the library.
