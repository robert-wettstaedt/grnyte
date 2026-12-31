# grnyte

npm workspaces. `apps/web` is the SvelteKit PWA: read `apps/web/AGENTS.md` before touching anything under
`apps/web/`. `apps/native` is the Expo app, with its own `apps/native/AGENTS.md`. The root holds what spans
packages: `deployment/`, `ci/`, `scripts/issue-sync/`, `openspec/`, `brand/` and the lint config.
`packages/shared` holds what both apps use, the message catalogue included.

## Gates

- **Look first.** New or visibly changed UI gets a Look choice before any build: effort (small/medium/large)
  and deviation (none/some/large) from the HIG/Material and Expo UI, alternatives, and a recommended one.
  Only a small fix with no deviation is built right away; anything else waits for the user's pick. For a
  pending look, the first screenshot for iPhone and Android goes to the user before `/review-loop` runs on
  code; work on parts that don't depend on the look may continue meanwhile.
- **Hand back whole.** A thread that has implemented a change hands back only when every `tasks.md` box is
  ticked, or the open one names an issue (`[later] #n`), `[blocks-PR]`, or `[you]` with what only the user
  can resolve. The planning hand-back before apply (suggesting `/openspec-apply-change`) is the one
  exception: its boxes are open by design.
- **Issues the repo's way.** Every issue an agent creates goes through `npm run issues:followup -- <parent> "<title>"`
  (sub-issue, roadmap project) and is then filled with `gh issue edit --body-file`. Never `gh issue create`.
  The `waiting-for-upstream` label goes on an issue that waits for a library (a fix or a version) or records
  a workaround for its fault, as below; name the package and the issue, pull request or version it waits for.
- **No desktop permissions.** Drive simulators with the CLI tools below; never ask for Screen Recording or
  Accessibility.

## Environment

- Xcode 27: Simulator.app is gone; DeviceHub.app is the GUI and has no CLI for posture or rotation.
- `/opt/homebrew/bin/idb`: `ui describe-all` (accessibility tree), `ui tap`, `ui rotate`, `ui text`; no
  desktop permission needed.
- `hinge` (`brew install artemnovichkov/tap/hinge`): iPhone Duo poses (`close`/`half`/`open`, `hinge <deg>`),
  `rotate`, `orient`, `screenshot`, `posture`, and `hinge <deg>` sends the simulator a HID hinge event
  through `simctl spawn`; no screen or Accessibility permission needed.
- `expo start` rewrites `apps/native/tsconfig.json`'s `include`, dropping `.expo/types/**/*.ts` and
  `expo-env.d.ts`. Restore it before committing; `apps/native/src/tsconfig.test.ts` fails when it is lost.

## Commands

The root holds only repo-wide scripts. A web one runs as `npm run <script> -w @grnyte/web`, or plain from `apps/web`.

- `npm test`: every workspace's vitest, plus the root `repo` project (`deployment/`, `scripts/`)
- `npm run check:prod`: assert a deployed env's signup/mail config (read-only)
- `npm run secrets:pull`: rewrite `apps/web/.env` from Bitwarden Secrets Manager; `BWS_ACCESS_TOKEN` picks the
  environment. `deployment/SECRETS.md` covers Vercel, the VPS and rotation

## Conventions

- Read `CONTEXT.md` before writing user-facing copy, i18n keys, or naming a domain concept (a sector
  is a typed area and "crag" is prose only; `send` covers `flash`/`redpoint`/`repeat`).
  It is the project glossary: skills that read or create `GLOSSARY.md` or `docs/adr/` use it
  instead and create neither.
- Code comments are one or two lines: the non-obvious fact, then stop. Existing long comments are
  not a model. Reasoning goes here, in `CONTEXT.md`, or a `schema.ts` column comment.
- One React component per module (lint: `grnyte/one-component-per-module`), private helpers, stories and tests included.
- One concern per module: definitions that have nothing to do with each other sit in separate modules.
- At most 7 modules per folder; `apps/web/AGENTS.md` says what counts as one and what is exempt, and so are a
  package's `src` root and the native app's `src/app` and `src/temp`. Split a folder that gets
  too full into subfolders by topic. Never merge modules, or keep a second component in one, to stay under the limit.
- i18n: keys in BOTH `en.json` and `de.json` of `packages/shared/messages/` (`domain_camelCase`, sorted), one
  prefix per domain (`areas_*`, never `area_*` beside it). No em-dashes anywhere.
- Check a value at its point of use, not a re-derivation of it: green means nothing until the probe
  is shown to reach the code that runs. In prose too: name the thing, don't count it.
- Deploys are not atomic for open tabs. These break them silently:
  - Moving an `apps/web` `.remote.ts` file or renaming a remote export (the endpoint id hashes the path).
  - Changing `manifest.id` in `apps/web/vite.config.ts` (pinned to `/`; changing it orphans installed apps).
  - Changing what a synced table's `id` maps to in `deployment/powersync/sync-config.yaml`: a device's first
    sync after it holds the old and new row side by side (same `nid`), so keyed lists throw
    `each_key_duplicate` until the sync completes.
  - Renaming a mutator or narrowing its args: args only widen within a release, removed
    remotes/mutators stay one more release.
  - Deleting or reshaping a route. Prefer id-based URLs.
  - Removing or renaming anything a native build calls or reads (a v1 route, mutator, query, synced
    table or column): it keeps answering until `app_versions.required` passes the last build that
    used it, not just one more release. A removal for privacy or security stops at once. Record the
    first and last build using a name on its `V1` entry, mutator or `schema.ts` column comment.
  - The error ingest (`/api/1/envelope/`) is such a route but gets no `X-App-Version`: the native SDK sends
    crash reports itself, so `app_update_required` never reaches its callers. The same holds for the update
    check (`/api/updates`), which `expo-updates` sends on every start.
  - Narrowing an `/api/app/v1/*` request or response: free until the first native build reaches
    testers outside the team. After that shapes only widen, and a narrowing ships as a new version
    prefix, except for the fixed answers `refused_for_security`, `app_update_required` and
    `api_version_retired`. `apps/web/src/lib/auth/app/contract/v1.contract.json` and its test hold the shapes.
  - Deploying what `app_versions.required` guards before raising it (read once a minute). It is a
    compatibility lever over the `X-App-Version` every app build sends, never a security control.
- `deployment/vercel-ignore.sh` skips the Vercel deployment of a commit that changes only the folders it lists.
  Nothing the web build reads may move into one of them.
- A new test is evidence only once seen red: make the one production edit that should break it, run,
  revert. Check the fixture for vacuity, and grep that the mutation applied. `npm run test:mutation -w @grnyte/web
-- --mutate <file>` (`test:mutation:server` for DB tests) does it mechanically; read
  `apps/web/stryker/README.md` first. The survivor list is the output.
- Answering clarification or grilling questions is not a go-ahead. Write the plan and stop until an
  explicit "start" / "do #1-#3". Wait once: after that go-ahead, work through every task it covers without
  stopping between groups. Stop only when done or when nothing left can proceed without the user.
- Commit messages are one subject line, `type(scope): summary`: no body, no trailer. Reasoning goes in
  the code or docs.
- Before handing back, over your paths only: `npx prettier --write`, `npx eslint`,
  vitest from the package's folder (in `apps/web`: `npx vitest run --project server` for `*.server.test.ts`
  and `*.remote.test.ts`, or `--project browser`; root tooling: `npx vitest run` at the root), then
  typecheck. Tests that count rows across a whole table run alone in `--project server-serial`
  (`SERIAL_TESTS` in `apps/web/vite.config.ts`); a new such test goes there.
- Also run `npm run lint:unused`, `lint:duplication`, `lint:health` (fallow, in CI). `lint:unused`
  has no baseline. The other two baselines only shrink: `npm run lint:baseline` removes stale
  entries, never accepts new ones. A deliberate finding gets
  `// fallow-ignore-next-line <kind> -- <reason>`, as do Svelte template reads fallow misses.
- Before updating a dependency, Dependabot's pull requests included: `gh issue list --label waiting-for-upstream`, check
  the issues that name an updated package and write the result in the pull request. An issue that waits for a library, or
  records a workaround for its fault, gets the label and names the package and the pull request or version it waits for.
- `*-PLAN.md` files are agent scratch: never commit or reference one (nor a "Decision N" in it).
  Durable decisions go into `schema.ts`, `CONTEXT.md` or here.
- Prefer the project skills in `.claude/skills/` over generic ones.

## Worktrees and parallel agents

Several agents share this repo and one local dev stack.

- **Commit only your own files**, staged by name. Never `git add -A`, `git add .`, `git commit -a`.
- **Never migrate the shared dev DB from a worktree.** `ci/local.sh up` starts a throwaway, migrated and
  seeded Postgres; then `ci/local.sh test <files>` and `ci/local.sh down`.
- **In a worktree, one plain git command per Bash call**: no loops, variables, `$(...)`, pipes, env prefixes
  or `git -C` to another checkout. The isolation guard refuses what it cannot read.
- **`gh pr create`, `gh pr edit`, `git push`, `adb` and `./gradlew` run plainly, one per call**: no variable in
  front, heredoc, pipe or redirect, or the call stops on a permission prompt. Write a pull request body with the
  Write tool first and pass it as `--body-file`.
- **Coordinate migration numbers** across branches before `generate:drizzle`; renumber on merge.
- **Report your worktree and `ListAgents` name** unprompted. Don't edit another agent's worktree.
- **Review the COMMITTED state** in a shared checkout: pin `git rev-parse HEAD` and
  `git status --short`, read with `git show <rev>:<path>`.
- **Relay findings in full**: every finding with `file:line` and failure case, numbered, with the
  pinned HEAD and status.
- **Review loops run through `/review-loop`**: run it after an implementation and open the pull request only
  after a clean round (`/start-issue` step 9); offer it after other non-trivial work. A review fanned to
  several sessions is one round: touch no tracked file until all have reported. Squash fixes into
  the commit they fix.
- **Shared slots come from `node scripts/slots/cli.mjs`** (alone it prints its usage) where your instructions name it, else
  from the coordinator, never from both: `phone`, `build`, `check` and the simulators. A full test run, type check or lint
  of a workspace or the repo is a full check: `node scripts/slots/cli.mjs run check -- npm test`, in the background.
- **Name simulators, containers and temp files `grnyte-<issue>`**, and clean up with `cleanup.sh`: builds stay until the
  merge, "clean everything up" is `all` (`/grnyte-verify-native`, "Cleaning up").
- **The browser is exclusive**: close your pages and say "browser is free". If you could not drive,
  report a finding as read, not driven.
- **Start roadmap work with `/start-issue <n>`** from the main checkout: it links the change to its
  issue (`x-issue`), whose comment then shows the change's open tasks (`scripts/issue-sync/README.md`).
- **Record found work before acting on it**: in scope, under `## Discovered` in `tasks.md`, marked
  `[blocks-PR]`, `[later] #n` or `[you]`; out of scope, `npm run issues:followup` (then `gh issue edit --body-file`
  fills it in), never `gh issue create`.
- **Stay inside the change's `x-paths`**; widen them in `.openspec.yaml` first. `npm run issues:gate -- <change> --draft`
  decides when a pull request may open, as a draft: tasks may still be open. Without `--draft` it decides when the
  pull request may be marked ready for review: every task is done.
- **Nothing personal or environment-specific in anything written** (specs, tasks, comments, commits,
  issues): no names, hostnames, local paths, addresses or keys. Task text becomes public on its issue.
