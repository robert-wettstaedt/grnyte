## Why

Every native work thread creates its own iOS simulators and deletes them after the merge. Claude's simulator tool asks
the owner for permission per device, so each new simulator is another prompt. A test showed that "Always allow",
pressed in the desktop app's simulator panel, holds for every session. A fixed set of simulators is allowed once.

## What Changes

- Four fixed simulators, `grnyte-shared-iphone-1`, `-iphone-2`, `-ipad-1` and `-ipad-2`, replace the ones each issue
  created. One session uses a simulator at a time, and asks for it first, as with the shared phone.
- The native verify skill gets a section "The shared simulators": wipe on taking, install the own build, set the own
  Metro port, shut down and report when done. "Build and run" and "Cleaning up" no longer tell a session to create one.
- A special device, such as the foldable, stays a simulator of the issue (`grnyte-<issue>-<role>`).
- `AGENTS.md`: the naming line covers those special devices, and names the shared ones.
- A test holds that `cleanup.sh` never deletes a shared simulator. The script itself does not change: it deletes only
  names that continue with the issue number after `grnyte-`, and `shared` is no number.

## Non-goals

- A script that takes and returns a simulator. The steps are a few plain commands, and the simulators hold no
  settings of a person that would have to be put back.
- The shared Android phone, native builds, and the web app's use of the simulator.
- Any permission setting. Those are the owner's.

## Capabilities

### New Capabilities

### Modified Capabilities

## Impact

- Agent tooling and docs only. No app code, entity module, route or table.
- Sessions that already have simulators of their own keep them until their merge, and `cleanup.sh` deletes those.
