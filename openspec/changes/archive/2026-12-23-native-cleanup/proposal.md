## Why

A native issue leaves builds, simulators, Docker volumes and bundlers behind after its worktree is gone, because they
live outside the worktree and nothing says whose they are. The disk filled up on 2026-12-23.

## What Changes

- `.agents/skills/grnyte-verify-native/cleanup.sh`, beside `phone.sh`, takes `list`, `builds` or `all` and an issue
  or worktree name. It shows sizes, deletes, and compares the free space before and after.
- An item belongs to the issue when its name is `grnyte-<issue>` or `grnyte-<worktree>`, with or without a suffix,
  or when it lies in or points into the worktree. An item that carries the number some other way is listed and left.
  A compose stack is judged by its project, and a name must start with an issue number, so the shared stacks never
  match. From outside a worktree the deleting modes want its full name, because an issue can have two.
- `all` refuses uncommitted work and commits that are neither on a remote nor the head of a merged pull request
  (merges are squashed, so the commit itself never reaches `develop`). A git command that fails counts as a reason to
  refuse. Both deleting modes refuse a worktree that
  another session has locked.
- `builds` covers the build output that Gradle writes into `node_modules/*/android`, about half of a worktree's
  native builds, and Xcode's build folder for the worktree. It keeps the packages Xcode downloaded: they are git
  checkouts, the sandbox forbids deleting a `.git/config` or a hook, and half a checkout breaks the next build.
- `apps/native/app.config.ts` makes Xcode build into `ios/build/DerivedData`, so the build goes with the worktree.
- `ci/local.sh` removes its database's unnamed volume with the container.
- The naming and the cleanup rule go into the native verify skill, `/start-issue` and `AGENTS.md`.

## Non-goals

- A global prune, and cleaning up after issues that did not follow the naming.
- Deleting Time Machine snapshots. The script names them when the free space does not rise.
- Changing the owner's sandbox settings.
- A free space limit before builds.

## Capabilities

### New Capabilities

### Modified Capabilities

## Impact

- In the agent sandbox the script can neither see nor stop processes, and it cannot read Xcode's own build folder until
  the owner allows it. It says so and prints the command for a terminal.
- A session cannot remove the worktree it is in. It leaves with ExitWorktree and runs the script again for the branch.
- A generated `ios` folder has to be generated again before its builds move inside the worktree.
