# Proposal

## Why

`node scripts/slots/cli.mjs` (#1954) hands out the phone, the simulators, the native build and the full check. The owner's
instructions now name it for all of them. `AGENTS.md`, `/grnyte-verify-native` and `phone.sh` still describe the way
before it: ask the coordinator, and say when a device is free. A session that follows them sends messages nobody waits
for, and may leave its slot taken.

## What Changes

- `AGENTS.md`: shared slots come from the slot script, without the coordinator as the other way.
- `/grnyte-verify-native`: the phone, a simulator and the build are taken and released with the slot script. It says when
  a session uses a shared simulator and when one of its own.
- `/review-loop`: the session gives the driving reviewer the device it holds.
- `phone.sh`: its messages on a taken phone, a refused return and a finished return name the commands to run, not a person
  to ask or tell. `--force` is for the session that holds the `phone` slot.

## Non-goals

- The slot script, and the owner's own instructions, which are not in the repo.
- `phone.sh` does not check who holds the `phone` slot. It only says when `return --force` is right.
- "Say browser is free": the browser is not a slot of the script.
- `cleanup.sh`: it still finds simulators named `grnyte-<issue>`.
- Product code, entity modules, routes and tables: none are touched, and nothing is client-breaking.

## Capabilities

### New Capabilities

- none (instructions and messages only).

## Impact

Four files that only agent sessions read or run. The issue's findings were checked again on `develop` after #1961: every
passage it names is still there.
