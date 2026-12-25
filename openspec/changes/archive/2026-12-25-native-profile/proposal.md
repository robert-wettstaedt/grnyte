# Proposal

## Why

The Profile tab of the native app still shows a temporary debug screen. A person cannot see their own name, avatar or
the numbers the web profile leads with.

## What Changes

- The Profile tab shows the signed-in person: avatar, name, sends, hardest grade and contributions.
- Sends and the hardest grade are read from the device, so they work offline. Contributions are counted by the server.
- A number that is not known shows a dash, never 0.
- The debug screen, with the push card and the sign-out button, moves behind a row on the profile page.

Reading the numbers is a change of its own that comes first (`native-profile-numbers`). Both build on the settings page
(#1271), which gives the tab its title and its settings button.

## Non-goals

- The person's own ascents: the second piece (#1551).
- The web profile's activity calendar, grade pyramid, projects, first ascents and favorites.
- Other people's profiles.
- Editing the name, email, password or avatar.
- The settings page and its button (#1271).
- A home for the push card and the sign-out button. They stay on the temporary screen until their own issues.
- The PWA: nothing in it changes.

## Capabilities

### New Capabilities

- `logbook/own-profile`: what a person sees about themselves on their profile in the native app, and what it says when
  a number is not known.

### Modified Capabilities

None.

## Impact

- `apps/native`: the page in `src/profile/` and the Profile tab's routes. No new native module, so no new native
  build.
- Tables read on the device: `users`, `grades`, `user_settings`, and those of `native-profile-numbers`. No schema change.
- No URL, remote function or manifest changes, so nothing here is client-breaking.
