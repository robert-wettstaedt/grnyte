# Tasks

## 1. The queue

Nothing to remove first: the folder is new, and `phone.sh` keeps its job. The tests go through the command, never through `queue.mjs`, because the command is what sessions use.

- [x] 1.1 Create `scripts/slots/config.mjs` and `scripts/slots/cli.mjs`, which so far reads the configuration and refuses unknown commands (path, fixed slots, simulators by kind, the checks from design decision 1) and its cases in a new `scripts/slots/slots.test.ts`, which runs the real command with `process.execPath` (the version manager's `node` needs the real `HOME`) and `HOME` in a temp folder and invented names: missing file, broken JSON, wrong limit, a name used twice. See each fail first.
- [x] 1.2 Create `scripts/slots/queue.mjs` (the `claims` table, one transaction per step, expiry, order, limit) and add `take` and `release` to the command. Tests, each seen red: two takers at once, order, a cut-off `take` keeps its place, a dead waiter is passed over, a quiet holder is replaced, release by a non-holder is refused, a kind (also one already held), the simulator limit, a `take` whose place is released ends, a `take` whose session is gone ends. Age claims by writing `seen` in the test's database, so that the script needs no setting for tests.
- [x] 1.3 Add `keep` (once, and for a number of minutes) and `run`. Tests, each seen red: `keep` renews and fails after a loss, a running `keep` ends on release and when its session is gone, `run` renews while its command runs, returns its exit code and gives the slot back, two `run`s of one session go one after the other, a `run` for a slot its session holds is refused, a stopped `run` frees the slot only after its command has ended.
- [x] 1.4 Add `status`. Test, seen red: holder, waiter and limit are shown, and an expired claim is still there afterwards.

## 2. Notes

- [x] 2.1 Add `scripts/slots/cli.mjs` to `entry` in `.fallowrc.jsonc`; `npm run lint:unused` passes.
- [x] 2.2 Add one line on the command to the root `AGENTS.md` ("Worktrees and parallel agents") that defines a full check, and replace the first bullet of "Build and run" in `.agents/skills/grnyte-verify-native/SKILL.md` ("One native build runs at a time") with one that names the build, the check, the devices and `phone.sh return --force` for a holder that is gone. Both say that the command counts where the owner's instructions name it, and that the coordinator is asked otherwise. Every command in them runs as written.
- [x] 2.3 Create the follow-up issue for the passages that change with the owner's switch (proposal, Non-goals), with `npm run issues:followup`, and fill it with `gh issue edit --body-file`. (#1957)

## 3. Verification

- [x] 3.1 Try it with parallel shells from a sandboxed worktree session, against invented slots in a temp `HOME` and once against the real state folder: contention, a wait that is stopped and repeated, a killed waiter (the real `node`, not the version manager's), a `run`. The local file for the real state folder is written by the implementing session outside the sandboxed shell and never committed.
- [x] 3.2 Run prettier, eslint, the root `npx vitest run`, `lint:unused`, `lint:duplication` and `lint:health`. No i18n keys and no app to drive: nothing visible changes.
- [x] 3.3 Search the diff for device names, ids, hostnames and local paths; none are in it.
