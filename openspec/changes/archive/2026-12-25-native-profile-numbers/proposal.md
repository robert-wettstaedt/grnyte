# Proposal

## Why

The profile page needs three numbers the native app cannot read yet: sends, hardest grade and contributions. Reading
them is a change of its own, so that the page's pull request holds only the page (`native-profile`).

## What Changes

- The native app reads the signed-in person's sends and hardest grade from the device.
- It asks the server for the contributions, through a route that exists.
- The temporary debug screen shows the three numbers in one line, so they can be compared with the web profile.

Nothing a person using the app is meant to see changes, so `.openspec.yaml` sets `skip_specs: true`. What the numbers
promise is specified with the page.

## Non-goals

- The profile page, its avatar and its texts (`native-profile`).
- Any other person's numbers.
- Keeping the contributions on the device.
- The PWA: nothing in it changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.

## Impact

- `apps/native`: a new `src/profile/`, one call in `src/sync/native.ts`, one line on the debug screen. No new native
  module, so no new native build.
- Tables read on the device: `users`, `ascents`, `routes`. No schema change.
- A native build now calls `POST /api/app/v1/users/contribution-count`, which exists. It is recorded there, because it
  then has to keep answering. No URL, remote function or manifest changes, so nothing here is client-breaking.
