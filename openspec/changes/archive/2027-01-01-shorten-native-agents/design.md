# Design

## What stays in `AGENTS.md`

A rule stays when it can apply to a change in any folder, or when it has to be known before a matching file is read: a
rule file loads only once a file it matches is read, so "use this component instead of your own" would come too late.

- Layout: one line per folder, with the component or function other folders are meant to use.
- Copy and language, commands, the UI rules that cover every screen, and facts that can hit any change.
- What fits no rule file and is needed from any folder: icons, loading placeholders, Markdown, settings, Storybook, the isolation of
  `src/temp`, press effects, theme, motion, worklets, and Android faults that shared `.tsx` files can bring in.
- A list of the rule files, each with when to open it by hand: before code of that area is written elsewhere or in a new
  file, before a diff of it is reviewed (reviewers read with `git show`, which loads nothing), and before a command that
  reads no matching file, such as a native build or an edit under the root's `patches/`.

## Remove before moving

A statement is removed, not moved, when the comment at the line it is about already says it, a test or lint rule fails
without it, or the component does it by itself. It moves only when a session would do something wrong without it before
it has read that line.

## Rule files

Paths are relative to `apps/native`, as those of `apps/web/.claude/rules/` are to `apps/web`.

| File            | Covers                                                              | Loads with                                                                                                                                    |
| --------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `forms.md`      | the owner's form decisions, fields, conflicts, text input, keyboard | `src/forms`, every `form` folder, `src/app/(modals)`, `src/auth/screens`, `src/auth/ui`, the search fields, `modules/scroll-to-row`           |
| `navigation.md` | routes, stacks, tabs, title bars, sibling bar                       | `src/app`, `src/shell`, `src/siblings`, `src/accessory`, `src/button`, `src/pages`, the files of `src/start` itself                           |
| `map.md`        | MapLibre, layers, camera, filter, sheets over the map               | `src/map`, `src/app/map-*`, `src/app/(tabs)/explore`, the block's `location` form and page, the feed's still maps                             |
| `guidebook.md`  | ascents, routes, areas, blocks, profile, favorites, feed            | those folders in `src`, and `src/map/place/body`                                                                                              |
| `start.md`      | splash, welcome page, signed-out pages                              | `src/start`, `src/auth/screens`, `src/auth/ui`, `src/auth/signedOut`, `src/logo`, `src/app/signed-out`, the root layout, `scripts/splash.mjs` |
| `android.md`    | what Expo UI's Compose parts do differently                         | every `*.android.*` source file                                                                                                               |
| `builds.md`     | native builds, dependencies, patches, updates                       | `app.config.ts`, `package.json`, the Metro and Babel configs, `modules`, `plugins`, `certs`, `src/update`                                     |

Sync, media and lists have no file: what is left of them after the removal fits into `AGENTS.md`.

A file that keeps only a few statements after the check is merged into its neighbour.

A rule stands in one file. Where two areas need it, both match that file's `paths`.

## How a lost rule is found

A table outside the repo lists every old statement with its fate: kept, shortened, moved to a file, or removed with the
reason. A reviewer gets the old and the new text without the table and compares statement by statement. Each loss it
reports is checked against the table, and is restored unless the recorded reason holds.

## How loading is checked

An agent with a fresh context reads one ordinary source file per rule file, chosen as a file where a rule of it would be
broken, and reports which rule files appeared. A probe with throwaway rules has shown that a nested rule loads this way,
that `(modals)` in a glob matches the folder literally, and that `apps/native/AGENTS.md` itself does not load with a file:
the root `AGENTS.md` names it, and a session has to open it. That stays as it is here (#1962).
