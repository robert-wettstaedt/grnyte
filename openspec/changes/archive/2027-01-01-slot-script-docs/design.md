# Design

## What exists

- The slot script: `take <slot>` waits and prints the name and UDID of a simulator, `keep <slot>` is the sign of life,
  `release <slot>` gives it back. A holder that is quiet for 15 minutes loses its slot to the next one who asks. A
  subagent has the slots of its session. The simulators it knows are in a file outside the repo.
- `phone.sh take` and `return` are another thing than the slot: they save and restore the phone's settings and leave a
  state file on the phone. The slot says who may use the phone, the state file says what has to be put back. A session that
  lost its slot leaves the state file behind, so the next holder of the slot has to run `phone.sh return --force`.

## Decisions

- **Order of slots:** whoever needs more than one takes `build` first, then a simulator, then `phone`. One order for all
  means that no two sessions wait for each other. An iOS build needs its simulator while it runs, so the session keeps the
  simulator right before the build starts and at least every 10 minutes during it.
- **Order on the phone:** `take phone`, `phone.sh take`, work with a `keep phone` at least every 10 minutes, `phone.sh return`,
  `release phone`.
- **A `keep` that fails** means that the device belongs to somebody else: stop using it at once.
- **`--force`** is for the holder of the `phone` slot only, whether the session before is gone or just quiet. All passages
  on it say so. After a forced return the phone is still the caller's, so that message leads to `phone.sh take`, not to
  the release.
- **Shared or own simulator:** a simulator from the slot script is the normal case. A session creates its own, named
  `grnyte-<issue>`, only when the owner asks for that, because the slot script does not count it in its limit. A kind the
  slot script does not have is reported as not checked. The issue leaves this rule open; it follows the owner's own
  instructions.
- **A shared simulator belongs to everybody:** a session sets the baseline right after the take, since a holder that lost
  the slot could not clean up: text size, appearance, posture, orientation and its own Metro port. It installs over what
  is there, puts its settings back and shuts the simulator down before the release, and never erases or deletes it.
- **Reviewers:** the session takes the device before it starts the reviewer. A subagent uses that one, and never takes or
  releases one itself.
- **No check in `phone.sh`:** it could ask `status` whether the caller holds `phone`, but the messages are enough, and
  `phone.sh` works without the slot script's file. Its usage comment names the slot.
- No names of simulators, limits or other facts of one machine go into the files: the repo is public.

## Look

Nothing visible changes.
