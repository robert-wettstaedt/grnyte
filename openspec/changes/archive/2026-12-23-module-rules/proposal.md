## Why

Native modules hold a component together with its private rows, buttons and panels. That makes a component hard to find.
A helper kept in its parent's module costs no slot under the limit of 7 modules per folder, and nothing says that a
full folder is split instead.

## What Changes

- A lint rule, `grnyte/one-component-per-module`, in `scripts/eslint/`, on for every `.tsx` file. It counts top-level
  functions with a PascalCase name, functions handed to `memo` or `forwardRef`, component classes and unnamed default
  functions. Hooks, render functions, contexts and `lazy()` imports do not count. `react/no-multi-comp` does not run
  under ESLint 10 and misses components that return no JSX.
- The root `AGENTS.md` gets both rules, the folder limit for every package, and the sentence that a full folder is
  split into subfolders by topic, never by merging modules. The review skill names them for the code reviewer.
- `apps/native/src/stories.test.ts` lets a component go without a story when only its own folder imports it and a
  story there shows it, directly or through its parent. Otherwise the new rule would ask for a story for every part moved out.
- `apps/native/src/start/` takes what `src/app/_layout.tsx` defined beside the layout: `SignedIn`, `ProfileCheck` and
  `TryAgain`. A file under `src/app/` would be a route. `SignedIn` takes the screens as children, because only
  `src/app/` may import from `src/temp/`.
- `(tabs)/_layout.android.tsx` renders its two icons where it used `TabIcon`.

## Non-goals

- Open pull requests. Their violations are listed for whoever rebases them.
- A lint rule for "one concern", which needs a reader, or for the number of modules in a folder.
- Splitting existing `.ts` modules.

## Capabilities

### New Capabilities

### Modified Capabilities

## Impact

- No behaviour changes in the app, and no URL, remote function or manifest id.
- An open branch with a second component in a module fails lint once it is rebased.
