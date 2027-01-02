# Native notification inbox: the row

## Why

The native app has no notification inbox yet (#1284): a push can arrive, but nothing in the app lists what was aimed at
the reader. The inbox is more than one pull request of work, so it is cut into four parts, and this change is the first:
the row that every later part draws.

## Scope of #1284 and its cut

| Part                                                                                                         | Where             |
| ------------------------------------------------------------------------------------------------------------ | ----------------- |
| The row of one notification, as a reusable component with a story per state                                  | this change       |
| The inbox's data: the shared sentence rule, reading the inbox, marking it read, the unread count, the badge  | a follow-up issue |
| The inbox page: the list with its days, the way in with its count, the offer to turn on notifications, empty | a follow-up issue |
| Opening a notification on its screen, from a running app and from a cold start                               | a follow-up issue |

## What Changes

- A new component draws one notification in the native app: what shows for who acted (a climber's disc, a symbol for an
  anonymous notice, or the frame of a ready video), the sentence with its names in bold, the region and the time on a
  second line, and below a thin line the route, block, area or ascent it is about.
- An unread row stands out by a tinted ground and a dot, and a screen reader says "Unread" first.
- The head of a feed entry (the picture, the sentence, the line below, and the link around the words) becomes a part of
  its own, which the feed entry and the inbox row both draw. The feed looks and behaves as before.
- The card of a feed entry takes a ground of another color, which the unread row uses.
- One new message, in English and German: the word a screen reader says for an unread row.
- What the research found on inboxes goes into the research findings.

## Non-goals

- Reading notifications from the device, marking them read, counting them and setting the app's badge.
- The page, its entry point, day headings, the offer to turn on notifications and the empty inbox.
- Opening a notification from the system's notification.
- Moving the PWA's sentence rule (`apps/web/src/lib/entities/feed/notification/row/caption.ts`) to the shared package.
  The row takes a message key and its values, which is what that rule answers.
- Any change to the PWA, a route, a table, a synced stream or a mutator.

## Capabilities

### New Capabilities

- `interface/native-inbox-rows`: what one row of the native notification inbox shows and says, and how an unread one
  differs.

### Modified Capabilities

None. `interface/native-feed-entries` keeps every requirement: the feed entry is only built from a shared part.

## Impact

- `apps/native/src/inbox/row/` (new): the row, what stands at its start, the row of what it is about, and its words.
- `apps/native/src/feed/entry/sentence/`: the head of an entry as a part of its own.
- `apps/native/src/feed/entry/` (`FeedEntry.tsx` and the two `edit/` modules that read its spacing),
  `apps/native/src/feed/card/EntryCard.tsx`, `apps/native/src/feed/place/PlaceItem.tsx`, `apps/native/src/theme/roles.ts`:
  use the shared head, take a ground, take another start picture, mix the unread ground.
- `packages/shared/messages/en.json`, `de.json`: one key.
- `.agents/skills/ux-research/findings.md`, `apps/native/AGENTS.md`, `apps/native/.claude/rules/guidebook.md`: the
  findings, where the inbox lives, and the card's rules for it.
- No URL, remote function, manifest, table, stream or mutator changes, so nothing breaks for open tabs or installed builds.
