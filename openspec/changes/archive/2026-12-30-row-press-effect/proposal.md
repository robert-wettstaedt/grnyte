# Proposal

## Why

Every row of the native app answers a press in its own way, and many not at all (#1886). A quick tap shows nothing on most of them, because the ground stands only while the finger is down.

## What Changes

- Every row that is drawn in React Native gets one shared press effect: Android's ripple, and on iPhone a ground that is there at once and fades out after the finger has gone.
- The shortest tap shows it too.
- A finger that starts to scroll on a row does not light it up.
- Links inside a row (a name, a link in a change) get the same effect, drawn a little larger than their words.

## Capabilities

### New Capabilities

- `interface/native-press`: how rows and links of the native app answer a press.

## Non-goals

- Buttons, chips, photos and avatars: #1887, which uses the same effect.
- Android's tabs, one shared row component (#1528), a new look for the feed's entries.
- Rows of Expo UI, which have the system's own effect, and links in the middle of a text, which React Native marks itself.

## Impact

`apps/native/src/ui/press/` is new. The rows in `ui/kind`, `route`, `map`, `markdown`, `ascents/row`, `topo/viewer` and `feed` use it. No table, mutator, route or remote function changes, so nothing breaks for an open tab or an older build.
