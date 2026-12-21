# Proposal

## Why

A reaction is saved only if it is exactly one emoji. The check for that, `isEmoji` in the shared package, uses the `v`
flag of regular expressions, and Hermes, the JavaScript engine of the coming native app, does not have it. In an iOS
Release build the check throws for every input, so the native app could not save any emoji reaction.

## What Changes

- `isEmoji` recognises emoji with the `emoji-regex` package instead of `\p{RGI_Emoji}` and the `v` flag, plus one
  rule that keeps refusing text symbols such as a bare `❤` or `©`.
- `normalizeEmoji` stays as it is: it works on Hermes.
- Web, server and app read the same list of emoji, instead of the one built into each engine.
- The nine single emoji that Unicode 18 adds are accepted at once. Today's check refuses them until the engine that
  runs it knows Unicode 18.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. No spec says which emoji count, and nothing a member can pick today is refused or stored differently, so the
change sets `skip_specs`. `sync/offline-writes` and `sync/mutations` must still hold for emoji taps.

## Non-goals

- Drawing emoji. React Native shows them with the phone's own font, and this check has no part in it.
- The emoji picker and its data.
- The database's length check on a reaction.
- Saving a reaction from the native app on real phones. `add-native-app` holds that check (its task 8.1).

## Impact

- Entity module: `packages/shared/src/entities/feed/reaction/schema.ts`. Its callers, the web mutators and the device
  queue, do not change.
- `apps/web/vite.config.ts`: the server build bundles `emoji-regex`, or it would pick up a build tool's version 8.
- New runtime dependency of `@grnyte/shared`: `emoji-regex` 11 (MIT, no dependencies, about 2 KB compressed).
- No table, column, mutator, remote function, route, URL or `manifest.id` changes. A tab loaded before the deploy
  keeps working: every emoji its check accepts, the new one accepts too.
- Browsers without the `v` flag, where reactions fail today, can react.
- i18n: no new copy.
