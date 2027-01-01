# Tasks

## 1. Passages

- [x] 1.1 `AGENTS.md`, "Worktrees and parallel agents": shared slots come from the slot script only. The line on names says "a simulator of your own".
- [x] 1.2 `grnyte-verify-native/SKILL.md`, "Ground rules" and "Build and run": slots for the phone, the simulators and the build, the order of slots, a failed `keep`, shared or own simulator, the baseline after a take and the reset before a release, subagents, no coordinator.
  - Apply note: One simulator at a time: release it before the next one. Before taking an earlier slot of the order, release the later ones.
  - Apply note: Right before the build starts, `keep` both `build` and the simulator. Release `build` before waiting for the phone.
  - Apply note: A subagent repeats `keep` itself while it drives, and one subagent at a time uses a device.
  - Apply note: After a failed `keep`: stop, and take the slot again before going on. `keep` the printed name, not the kind.
  - Apply note: Whoever signed in against a stack of their own signs out before the release.
- [x] 1.3 `grnyte-verify-native/SKILL.md`, "The shared phone" and "Cleaning up": `take phone` and `release phone` around `phone.sh`, and the name `grnyte-<issue>` for an own simulator only. The comment on `--force` says who may use it.
- [x] 1.4 `grnyte-verify-native/phone.sh`: a taken phone and a refused return name `phone.sh return --force` for the holder of the `phone` slot only; a return names the `release phone` command, a forced one `phone.sh take`. The usage comment names the slot. Verify all four messages with stand-ins for `adb` and `curl`.

- [x] 1.5 `review-loop/SKILL.md`, brief of the driving reviewer: the session takes the device and names its slot, UDID and Metro port. Found in the code review.

## 2. Checks

- [x] 2.1 Search `AGENTS.md`, `apps/*/AGENTS.md`, `.agents/` and `.claude/agents/` without case for "coordinator", "ask for", "is free", "when you are done" and "session that is gone": no passage asks for or announces a slot by message.
- [x] 2.2 Run prettier over the touched files, `bash -n` on `phone.sh`, `scripts/nativeCleanup.test.ts` and the gate. No code of an app changes, so there is no typecheck, no fallow run and no drive.
