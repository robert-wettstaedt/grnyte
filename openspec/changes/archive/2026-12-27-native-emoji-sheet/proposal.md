# Native emoji sheet

## Why

The reaction bar (#1576) offers five emoji. On the web a "+" beside them opens every emoji with a search, and the owner wants the same in the app.

## What Changes

- A component `EmojiSheet` in the app: every emoji in groups with a title, and a search in the reader's language. A tap hands one to the parent, which closes the sheet.
- A category bar, below the emoji on iOS and above them on Android: one icon per group, a tap jumps there, and the group one looks at is marked. Seven icons join the shared list.
- A component `Sheet`: the system's bottom sheet over the page with a title. The sheet of who reacted uses it next.
- `normalizeEmoji` of the shared library becomes an export, so that a chosen emoji has the same form as a stored one.
- New copy in both languages: the titles of the nine groups.

## Non-goals

- The "+" that opens the sheet, and everything else of the reaction bar. That is a later change under the same issue.
- Skin tones, and a row of emoji used lately.
- Changes to the web's picker.

## Capabilities

### New Capabilities

None. No screen shows the sheet yet, so the change skips specs; the page brings them.

### Modified Capabilities

None.

## Impact

- App: new folders `src/feed/reaction/emoji` and `src/ui/sheet`, and `emoji-picker-element-data` as a dependency. The web has it already. Both languages
  add about 0.9 MB of text to the app's bundle before compression.
- Web: seven icons more in its map, which nothing shows yet.
