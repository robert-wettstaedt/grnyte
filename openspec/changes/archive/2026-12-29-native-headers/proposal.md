# Proposal

## Why

On Android the close and back buttons in a header stand on a round ground. The maintainer decided this for the whole native
app and confirmed it on 2026-12-29, but no spec says so. An agent therefore proposed removing the ground (#1860).

## What Changes

- A new spec says that the ground is there on every page and sheet, that it deviates from Material on purpose, and where the
  exception is.
- The entry on `src/button/` in `apps/native/AGENTS.md` says that the ground is a decision and stays.

The deviation: Material's [app bar page](https://m3.material.io/components/app-bars/guidelines) says to use only one filled
or tonal icon button in a bar, for the main action. The app keeps the ground, so that these buttons look like its other
round buttons.

## Non-goals

- Any change to how the buttons look. The topo viewer keeps the system's arrow without a ground, as the photo viewer keeps
  its own cross.
- iOS.

## Capabilities

### New Capabilities

- `interface/native-headers`: the ground of Android's close and back buttons. `interface/native-forms` covers forms only.

### Modified Capabilities

None.

## Impact

- `apps/native/AGENTS.md` and the specs. No code, entity module, route, table or text of the app changes.
- Client-breaking: nothing.
