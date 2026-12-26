# Native feed frame

## Why

Every entry of the app's feed (#1316) says who did what and when. That frame comes first, alone, so that the ascents,
places and photos that later stand inside it can be reviewed one at a time (#1575, #1579).

## What Changes

- A component `FeedEntry` in the app: the person's avatar, the sentence, a second line with the counts and the time, and
  room below for what the entry is about.
- The entry is open: no box and no ground of its own. iOS draws a line between two entries, Android leaves space. Only
  the climbs will sit in a box, which was chosen from a sketch of two versions.
- It draws the card that `eventCard` in `@grnyte/shared` returns, so it speaks the web's sentences.
- Cutting a sentence around its names moves from the web to the shared library, and both apps use it.

It is enough on its own for entries without content: someone joined or left, a role changed, something was deleted, an
import ran.

## Non-goals

- What stands inside: ascents and the claim (#1575), reactions (#1576), places and photos (#1579), small edits as one
  quiet line (#1580).
- The page, its days, its data and opening an entry (#1577, #1578). The component appears in Storybook only.
- A page for another person. The frame reports a tap on the avatar, the page decides where it leads.
- New copy.

## Capabilities

### New Capabilities

None. No screen shows the frame yet, so the change skips specs; the page brings them.

### Modified Capabilities

None.

## Impact

- App: a new folder `src/feed/entry`, one module in `src/i18n`. No route, table, query or write.
- Web: `lib/ui/i18n/message.ts` calls the shared splitter. `splitMessage` keeps its name and signature, nothing looks different, and no
  URL, remote export or mutator changes, so open tabs notice nothing.
- Builds on the shared rules of #1573.
