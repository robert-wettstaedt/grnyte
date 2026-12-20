# Plan review: split-monorepo

Status: clean (2026-12-20). Subtraction (task 1.4) and test-first seams (design "Test-first seams"; tasks 1.10, 3.2, 5.1, 5.3) folded in after review, agreed with the user.

## Rounds

- Round 1, snapshot `cbbe6c32617ab874ad67bf92efa9b0ca4ca0ff06`: reader, grounding, security. Not clean: 6 blockers, 9 majors. Three decisions answered by the user (Vitest per package, remote shims, group names).
- Round 2, snapshot `9dfc6fb30c5790ed630e8d5a128874d421d99eef`: reader (fresh), grounding, security. Not clean: 2 blockers (P24, P25), all fixed.
- Round 3, snapshot `b1c078fc40bb3c98c6fdd66afe7052e377437c5a`: reader (fresh), grounding, security. Not clean: 1 blocker (P36, reopening P25), fixed after the round. Cap of 3 rounds reached.
- Round 4 (user-approved), snapshot `b9b6c32ecf7a1c57786b77419ee6a928b4f18aee`: reader (fresh), grounding, security. No blocker; one major (P41) on the round 3 fix, implementation-level, so the review converged: fixed in 5.1 and marked clean.

### Round 1 paraphrases (reader, verbatim)

**What this proposes.** The PWA moves into `apps/web` (`@grnyte/web`) under npm workspaces. A new raw-TypeScript
package, `packages/shared` (`@grnyte/shared`), takes the PowerSync client schema, local tables, SQL and row helpers,
so the native app (#1147) can import them. The move is then used to reorganise `src/lib` so that no folder holds
more than 7 modules: entities are grouped by domain, each entity gets `model/` and `write/`, and components owned
by one entity move into it. It ships as a series of PRs: the move, a COMMENT card-node detach, the shared
package, one PR per area, and finally one PR that moves 12 `.remote.ts` files and accepts a single release in
which already-open tabs get 404s on those calls.

**How the existing system works, per this plan.** Today one root npm package holds the PWA. Root files reach into
it by relative path: the vite test globs, Stryker, `deployment/announce.ts`, the PowerSync schema generator,
`ci/local.sh`, fallow and CI. Kit 2.70.4 derives a remote function's id from the defining file's path relative to
the build directory, so moving a `.remote.ts` file changes its id, but running the build from `apps/web` does
not. The PowerSync client schema and SQL are generated from `deployment/powersync/sync-config.yaml` into
`src/lib/powersync`. Their only link to app code is `sql.ts` importing the `COMMENT` card node from
`commentRows.ts`.

Both paraphrases match the intent.

## Claims

Grounding's claim table, round 1: Kit remote-id derivation, npm and Vercel `cwd`, Vite `fs.allow`, the PowerSync
peer relation, `common`'s exports, fallow's version, the `COMMENT` edge, the 15/12/3 remote list, `tree.md`
placing every file and the entity facts hold. Contradicted: a root base tsconfig (#P1), `emails/` tracked (#P4),
`issues:*` reading `.env` (#P5), the six modules having package-safe tests (#P11), "imports are absolute" (#P13),
the proposal's counts (#P21), the glossary claim (#P22). Missing: `--project server` from the root (#P2).

## Findings

| # | raised by | file:line | severity | claim | status | reason/evidence |
|---|---|---|---|---|---|---|
| P1 | grounding, reader | design.md:51, tasks 1.1, 3.1 | blocker | No root base tsconfig exists; root `tsconfig.json` is the app's (extends `.svelte-kit`) and no task moves or creates one | fixed | 1.1 moves `tsconfig.json`; 1.2 creates root `tsconfig.base.json` |
| P2 | reader, grounding | design.md:70-71, tasks 1.3 | blocker | Vitest 4.1.12 does not expand a nested project's `test.projects`; `--project server` from the root matches nothing; Vitest keeps cwd at the root so `dotenv/config` misses `apps/web/.env` | fixed | user chose Vitest per package plus a root `repo` project (design 3, task 1.3) |
| P3 | grounding, reader | tasks 1.3, design.md:7 | major | Root-level tests (`deployment/**`, `scripts/issue-sync/**`) lose their project once `vite.config.ts` moves | fixed | root `repo` project runs them (task 1.3) |
| P4 | grounding, reader | proposal.md:47, design.md:54, tasks 1.1 | blocker | `emails/` is gitignored generator output, `git mv` fails; local GoTrue template server serves the old path | fixed | dropped from the move list; 1.4 points `generate.ts` output and the README's template server at `apps/web/emails` |
| P5 | grounding | design.md:73, tasks 1.5 | blocker | `issues:*` reads Keychain or shell env, not `.env`; the real `.env` readers (`announce.ts`, `dotenv/config` in DB test helpers) are missing | fixed | readers listed in design 3 and task 1.6 |
| P6 | security | tasks 1.2, design.md:68 | major | npm honours `overrides` only at the root; moving them re-opens the Dependabot pins (`cookie` under Kit) | fixed | overrides stay at the root; 1.2 checks `npm ls cookie sharp postcss-selector-parser tinypool` unchanged |
| P7 | security | tasks 1.5, 1.10, design.md:72, 189 | major | The sandbox and auto-mode read-deny name the root `.env` only; `apps/web/.env` would be readable | fixed | new [you] task 1.5 widens the deny to `**/.env` before any `.env` moves, verified by a refused sandboxed read |
| P8 | security, grounding, reader | tasks 1.4 | apply-note | `.gitignore` root anchors (`/test-results/` etc., `!src/lib/components/Icon/`) stop matching; e2e traces with cookies become untracked | apply-note | written under 1.4 |
| P9 | security | tasks 1.3, 4.9 | apply-note | Gates, contract and tenancy tests resolve paths from cwd; `v1.contract.test.ts` writes a fresh baseline when its JSON moves | apply-note | written under 4.9 |
| P10 | grounding, reader | design.md:95, tasks 3.2, 3.4 | major | The six modules' only test needs Postgres and `$lib`; the `shared` project would have no tests and Stryker nothing to kill | fixed | 3.2 adds package unit tests first (seen red); `schema.server.test.ts` stays in the web app importing from the package |
| P11 | grounding | tasks 3.3 | apply-note | Generator template emits `@powersync/web` and hard-codes `../src/lib` paths | apply-note | written under 3.3 |
| P12 | grounding | design.md:7 | apply-note | Missed reach-ins: `scripts/powersync/client`, `deployment/authConfig`, `brand/` scripts writing `static/`, paraglide `project.inlang` | apply-note | written under 1.1 and 1.4 |
| P13 | grounding | design.md:187 | blocker | "Imports are absolute" is false: db scripts run by tsx and tests importing routes use relative paths | fixed | design risk reworded; group 4 checks typecheck and runs each moved tsx script's `--help` or dry run |
| P14 | grounding, reader | tasks group 4, 4.1 | major | No group 4 PR checks remote ids; 4.1 moves `logging/errors.remote.ts` | fixed | every group 4 PR runs 1.8's id diff (identical); 4.1 leaves `.remote.ts` files in place |
| P15 | grounding, reader | tasks 4.1 vs 4.9 | major | Configs repointed only in 4.9 leave `develop` broken; stale `SERIAL_TESTS`, `NODE_ENVIRONMENT_TESTS` and the eslint `remote/**` block fail silently | fixed | each group 4 PR repoints every config and AGENTS.md path it moves; grep for its old paths finds none |
| P16 | reader | design.md:133-143, AGENTS.md:134-135 | major | Removed remotes stay one more release; a thin defining file at the old path keeps the old id and was neither chosen nor rejected | fixed | user chose shims for one release (design 6, tasks 5.2, 5.3) |
| P17 | reader | tasks.md:4-5 | apply-note | Small import-heavy files fall below git's default rename similarity | apply-note | written in the move check |
| P18 | reader | AGENTS.md:114, scaffold-entity skill | apply-note | Entity template text describes the flat layout | apply-note | written under 4.1 |
| P19 | reader | tree.md:372, 484, 319-320, 442 | apply-note | `auth/index.ts` is a module imported about 100 times; `tree.md` still calls the schema move and `COMMENT` edge later work | apply-note | written under 4.9; `tree.md` notes updated in group 3 |
| P20 | grounding | tasks 1.2 | apply-note | `engines.node`, `volta`, `repository.url` must sit in `apps/web/package.json`; root needs the eslint and prettier plugins | apply-note | written under 1.2 |
| P21 | grounding | proposal.md:7 | blocker | 50 and 52 are file counts, not modules (39 and 31) | fixed | proposal counts in modules |
| P22 | grounding, reader | design.md:173 | blocker | `logbook` and `feed` are not CONTEXT.md headwords; `community` means people, not the region or roles; `client` means the whole PWA | fixed | user chose `membership` and `ui`, plus CONTEXT.md headwords (design Target tree, task 1.8) |
| P23 | grounding | design.md:82 | nit | "task 2.x" should be 1.8 | fixed | |
| P24 | reader, grounding | design.md:160-166, tasks 5.2 | blocker | Kit registers a remote file only when Vite loads it (`transform` of `vite-plugin-sveltekit-remote`); a shim nothing imports registers no id | fixed | verified at `kit/src/exports/vite/index.js:840-890`; `src/hooks.server.ts` imports each shim for its side effect, removed with the shims (design 6, tasks 5.3, 5.4) |
| P25 | grounding | design.md:162, 214 | blocker | "a remote file is a line per export" and "the shim holds no logic" are false for `regions.remote.ts` (inline wrapper) and `read.remote.ts` (inline schema) | fixed | new task 5.1 extracts both before the move; design 6 names them |
| P26 | security | tasks 5.2, design 6 | apply-note | A shim may pass a looser or no schema; every check stays green | fixed | shims pass the same exported schema constant (design 6, task 5.3); apply note under 5.3 for review |
| P27 | grounding, reader | tasks 5.1-5.3 | apply-note | `gates.test.ts` keys `NO_GATE` and `PRE_SESSION` by file path; moves and shims change them | apply-note | written into tasks 5.2, 5.3, 5.4 |
| P28 | reader | tasks 5.2, design 6 | apply-note | `fallow-ignore-next-line` covers neither the clone nor the unused file | apply-note | `fallow-ignore-file`; the hooks import keeps shims used |
| P29 | grounding, reader | tasks 1.3 | apply-note | Count check cannot balance (`authConfig.test.ts` ran in `browser`); `npm test` is watch mode | apply-note | 1.3 compares all-project totals with `vitest run` |
| P30 | grounding | design.md:12-13, tasks 1.4 | apply-note | The `cwd` reader is `evaluate.server.ts` at load, imported by eight tests and the generator | apply-note | design Context and the 1.4 note name it |
| P31 | reader | tasks 3.1, 1.3 | apply-note | The `shared` project runs nowhere by default | apply-note | 3.1: root `npm test` and `ci.yml` run it |
| P32 | reader | tasks 1.4, `.openspec.yaml` | apply-note | `brand/**` outside `x-paths` fails the issue gate | fixed | `brand/**` added to `x-paths` |
| P33 | reader, grounding | tasks 1.8, design Target tree, proposal.md:25 | apply-note | `feed` defined via `stream`; "entity groups" reuses `group`; "sorted" check undefined | apply-note | definitions reworded; `entities/<domain>/`; 1.8 check rewritten |
| P34 | grounding | tasks 4.9 | nit | `v1.contract.test.ts` fails loudly first, then passes on a fresh baseline | fixed | note reworded |
| P35 | grounding, reader | design.md:61, tasks 1.2, proposal.md:51 | nit | `apps/web` extends both configs; merged bullet | fixed | |
| P36 | reader | design.md:166-169, tasks 5.1 | blocker | Reopens P25: most of the 12 remote files hold inline bodies or schemas (`signOut` with its `returnPath` redirect guard, `sendTestPush`, `removalStatement`, and others), not two | fixed | verified (`=>`/`z.` in seven more files); design 6 lists them; 5.1 extracts every inline body and schema of the 12, checked by grep |
| P37 | reader | tasks.md:3, 5.5, 5.6 | apply-note | 5.5 and 5.6 sit in no PR; the shims keep old folders alive until 5.4, so the cap count fails before then | fixed | 5.5 and 5.6 go with 5.4 |
| P38 | grounding | `.openspec.yaml` x-paths | apply-note | `*.json` and `*.jsonc` skip dotfiles under `path.matchesGlob`; the fallow config and baselines fail the gate | fixed | listed by name |
| P39 | grounding | tasks 5.1 | apply-note | The extracted `read.remote.ts` schema cannot stay in the remote file (Kit throws on non-remote exports) | fixed | 5.1 and design 6 put it in `.server` or `dto` |
| P40 | reader | design.md:13 | nit | Seven tests, a fixture and the generator import `evaluate.server.ts`, not eight tests | fixed | |
| P41 | security | tasks 5.1, design.md:167 | major | No test calls `signOut` or `sendTestPush`, and both are `NO_GATE`, so an extraction dropping the redirect refine or the `userFk` filter passes every 5.1 check | fixed | converged (sits on the round 3 fix, implementation-level): 5.1 writes both tests first, each seen red by removing its guard |
| P42 | reader | tasks 5.1, design 6 | apply-note | A wrapper in another module drops gates out of `gates.test.ts`'s reach, silently for `listAllRegions` (live-session scope); wrapper names clash with v1 callers | apply-note | written into 5.1 |
| P43 | grounding | tasks 5.1 | apply-note | Regex `z.` matches `finalize*` in `files.remote.ts` | apply-note | 5.1 greps with `-F` |
| P44 | reader | design.md:249 | nit | Migration step 4 still said "two inline wrappers" | fixed | |
