# Edits as one quiet line in the feed

## Why

In the native feed (#1316) a renamed route weighs as much as a new one: an avatar, a large sentence, a line below. On a day with many edits they push the
climbs and the new places off the screen.

## What Changes

- An entry in which every event edits a field of an area, block, route or file, and to which nobody has reacted or commented, is one small gray line: a pen,
  who changed what, how many edits and when, and an arrow that points down. The rule is the shared one (`tier: 'compact'`), as on the web.
- A tap grows the line into the full entry that such an edit has once somebody reacted: avatar, sentence, the row of each place with its link, photos and
  reactions. The arrow, now pointing up, makes it a line again. As with new places, only an entry about one place offers the button to react.
- A full entry never shrinks by itself. Someone who reacts to an opened edit, or takes the last reaction back, keeps the entry as it is.

The owner has a sketch of this and of an alternative, in which the line opens the place at once and edits take no reactions. This change builds the recommended
one, until the owner chooses otherwise.

## Non-goals

- "Show changes", the before and after of an edit. Comments.
- Which edits are grouped, and what the sentences say (#1621).
- Remembering which lines are open once the list has dropped them, far out of sight, or when an older edit joins the entry as the reader loads older ones.
- A layout of its own for tablets.

## Capabilities

### New Capabilities

None: `skip_specs`, like the other pages of the native app.

### Modified Capabilities

None.

## Impact

- App only: a new folder `apps/native/src/feed/entry/edit/`, room for an arrow in `feed/entry/FeedEntry.tsx`, a small form of `Sentence.tsx`, which moves to `feed/entry/sentence/` with `words.ts`, and the page's choice of
  entry. Three rules about the small tier go, because the new component now decides it in one place.
- No new message, URL, remote export, mutator, statement or synced table. Tabs of the web app that are already open notice nothing.
