# Tasks

## 1. The script, test first

- [x] 1.1 `scripts/nativeCleanup.test.ts`: real git in a temporary repository, stand-ins for `docker`, `xcrun`, `gh`,
      `ps`, `plutil` and `tmutil`. Each safety rule seen red by removing it from the script
- [x] 1.2 `cleanup.sh` with `list`, `builds` and `all`
- [x] 1.3 `all` against a simulator, container, network, volume, image tag and temporary folder made for the test;
      `list` only against the worktrees in use

## 2. Fewer leftovers

- [x] 2.1 `apps/native/app.config.ts` moves Xcode's build folder into the worktree; checked with one real build
- [x] 2.2 `ci/local.sh` removes the unnamed volume

## 3. Rules

- [x] 3.1 The native verify skill, `/start-issue` and `AGENTS.md`

## 4. Verify

- [x] 4.1 prettier, eslint, the root and native vitest projects, typecheck, `lint:unused`, `lint:duplication`,
      `lint:health`
- [x] 4.2 `builds` on this change's own iOS build
