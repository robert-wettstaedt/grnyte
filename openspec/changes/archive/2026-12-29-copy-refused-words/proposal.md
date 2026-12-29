# Proposal

## Why

When the server refuses a change, the native app's notice gives the person's words back only through the system's share
sheet (#1475). Copying takes two taps there, and the notice has to hide while the sheet is open. The reason was that a Copy
button needed a new native build. That build exists: `expo-clipboard` came with the parking page. The notice can also
say "Open it to check your change" where it offers no Open.

## What Changes

- The notice of a refused write shows "Copy" where it showed "Share". One tap copies the words, and the button says "Copied"
  for a moment.
- "Someone else changed it before you. Open it to check your change." becomes "Someone else changed it before you.", in
  English and German, in both apps. Where the change can be opened, the Open button stands below the sentence.
- The code that hid the notice under the share sheet goes.

Tables read from the device: `write_outcomes`, as before. No entity module, route, remote function, mutator, table, URL or
`manifest.id` changes, so nothing is client-breaking. The message key stays; an open tab and an older build keep their old words.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/native-client`: the notice of a refused write copies the person's words.
- `logbook/native-ascent-form`: notes of a refused ascent without its route are copied, not shared.

## Impact

- `apps/native/src/ui/refusals/`, `ToastAction.tsx` and a story in `apps/native/src/ui/toast/`, `packages/shared/messages/`, and one web test that
  quotes the sentence.
- Builds on #1803 (merged), which gave the card its Open button.

## Non-goals

- Open for refused edits of areas, blocks and routes: a follow-up issue, on top of what #1803 builds.
- Open for a refused comment: it needs the native comment thread, which does not exist yet.
- Share elsewhere in the app, and any change to the web app's notice other than the sentence.
