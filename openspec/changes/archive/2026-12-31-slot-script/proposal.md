# Proposal

## Why

Several agent sessions work on one Mac and share one Android phone, a few iOS simulators, and room for one native build and one full check at a time. Today one coordinating session hands these out by message. In ten days it received 2,704 messages, 87 % of them about the phone, a simulator, a build or a check. Each message wakes the coordinator, each answer wakes the asking session, and each of them sends its whole context again (figures from issue #1954). A session should get, wait for, keep and give back a slot from its shell, with no message and no tokens spent on waiting.

## What Changes

- New command `node scripts/slots/cli.mjs` with `take`, `keep`, `release`, `run` and `status`.
- Slots: `phone`, `build` and `check` (one each), and the simulators that a local file lists, with a limit on how many are taken at once. A simulator is asked for by name or by kind ("any iPhone").
- Whoever asks first gets a slot first. A holder that gives no sign of life for 15 minutes loses the slot to the next one.
- The simulators' names and ids come from `~/.config/grnyte/slots.json`, outside the public repo. Without that file every command stops and says what to put there.
- One line on the command in the root `AGENTS.md`, and one in `/grnyte-verify-native`. Both say that the command counts where the owner's instructions name it, so that a slot is never handed out by the coordinator and by the script at the same time.

## Non-goals

- Starting or stopping simulators, builds or checks, and saving or restoring the phone's settings (`phone.sh` does that).
- A special mode for the owner's own use of a device: `take` and `keep` from a normal terminal cover it.
- Handing out slots across machines.
- Changing the rule that slots go through the coordinator. The owner switches that over in the project instructions, which are not in the repo.
- The other passages that describe the coordinator's way (`phone.sh`'s messages, "ask for it first" and "say the phone is free" in `/grnyte-verify-native`, a simulator of one's own per issue). They hold until the switch, and a follow-up issue changes them with it.

## Capabilities

### New Capabilities

- `development/slots`: how agent sessions on one machine share the phone, the simulators, the native build and the full check.

### Modified Capabilities

- none.

## Impact

New files under `scripts/slots/`, one entry in `.fallowrc.jsonc`, one line each in `AGENTS.md` and `.agents/skills/grnyte-verify-native/SKILL.md`. No entity module, route, table, URL, remote function or `manifest.id` is touched, so nothing changes for users or open tabs. No new dependency: `node:sqlite` ships with the Node 24 the repo already requires.
