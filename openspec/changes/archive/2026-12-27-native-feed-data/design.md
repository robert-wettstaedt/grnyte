# Design

## Context

- The PowerSync stream `feed` brings the newest 100 events per region and category (ascents, other edits), flagged `feed_recent`, with their changes and emoji. `EVENT_WINDOW_SQL`
  (`packages/shared/src/powersync/sql.ts`) reads a page of them, each as one JSON card with everything its entry names, and `cardRow(EVENT_CARD, ...)` (`cardTree.ts`) turns the card into camelCase rows. Both are shared.
- An event's card needs six streams: `feed`, `map` (areas, blocks), `guidebook`, `region_activity`, `media` and `members`. All subscribe by themselves.
- The horizon is the newest 100th event among the regions and categories that have 100. The statement answers down to it and no further, because below it one of them may have events the device lacks.
- The web wraps this in `windowParameters`, `windowAnswer` and `cardsOf` (`apps/web/src/lib/sync/powersync/streams/shape/eventRows.ts`), maps with `toEvent` (`apps/web/src/lib/entities/feed/event/model/mapper.ts`) and holds
  the page's state in `eventFeed` (`apps/web/src/lib/entities/feed/event/feed/feed.svelte.ts`).
- `groupEvents` and `eventCard` are shared and take any entity type. The app's is `FeedEntity` (`apps/native/src/feed/ascent/entity.ts`).
- The queue is shared too: `enqueue` with `reactionQueue` and `markFeedSeenQueue`, both in `nativeQueueable`. Their `apply` writes the device's own rows, so a watched read shows the change at once.
- `useRead` (`apps/native/src/sync/read/useRead.ts`) watches a statement and can tell "nothing there" from "not there yet". `saveFavorite` (`apps/native/src/handoff/save.ts`) is how the app saves today.

## Goals / Non-Goals

Goals: the page needs one hook and no rule of its own; every rule has a test on a device database. Non-goals: as in the proposal.

## Decisions

1. **The statement's rules move to the shared package, the mappers stay apart.** `WindowRow`, `cardsOf`, `windowAnswer` and `windowParameters` move to `packages/shared/src/entities/feed/event/read/window.ts`, `eventParentRef` to
   `entities/feed/event/read/parent.ts` and `fileParent` to `entities/guidebook/file/parent.ts`. Copies in the app could drift, and then both apps would group the same events differently. The web keeps `toEventRow` where it is.
   The two `toEvent` differ in media, route, name and link types, so sharing them would share little: the app gets a small one, as `toAscents` did.

2. **The app's mapper is `toEvent(card, context)` in `apps/native/src/feed/data/event.ts`.** `context` holds `membersSynced` and the regions' names. What it fills, beyond the plain fields:
   - Names of things stay as stored, trimmed, and may be empty: the entry then says "Unnamed". A block without one gets its place, "Block 3", through `displayName` (`apps/native/src/sync/refusal.ts`).
   - Names of people are empty while they are on their way, which draws the loading bar, and never for good: "Deleted user" without an account, "Someone" once all members have synced and the person is still missing. This holds for the
     actor (then with `id: null`), the climber, everyone who reacted, and the member a role change or a removal is about. An invitation needs no rule here: the shared sentence takes the address from `metadata`, also for a revoked one.
   - A route's entity carries `routeId`, the community's `gradeFk` and `rating`; an ascent's also the climber's own values and its files. The mapper reads the card's JSON with its stored column names, as the app's other rows, so its files fit `toMediaFile` once the video and the uploader are lifted out of their nesting; `bunnyStreamFk` is the file's `guid`.
   - A file borrows the entity of what it hangs on, as on the web. Something that is no longer on the device gives no entity, and the entry says what the shared rules say for that.
   - The people part is one function, `personName(fk, username, membersSynced)`, in `apps/native/src/feed/data/person.ts`.

3. **Two reads, as on the web.** One window up to the mark (`upTo`), one of what is newer (`after`). The mark is the newest event the reader has caught up with. Rows that arrive while reading only raise `newCount`; `acknowledge` takes them in.
   One read split in code would push old rows off the end as new ones arrive.
   `useRead` keeps the rows of its older parameters until the new answer and then says `answered: false`. So:
   - The second read counts only once there is a mark and it has answered for it. Before, it would give the newest 50, and the page would flash "50 new".
   - `cut` and `hasMore` come from an answered window only. While the next page is on its way `cut` is false and `hasMore` true. While the same page is read again they keep their values.
   - `state` stays `shown` while there are rows, also held ones, so that a page or a mark never empties the list.
   - After `acknowledge` the new events are in the list once the window has answered. The count is 0 at once.

4. **When the mark is set the first time.** Once the window is confirmed, has rows, and the page is in front. "Confirmed" means each of the six streams has synced since the database opened, or offline has ever synced, and the window has answered since (`useRead` reads again when its `arrived` changes): `answerOf`
   in `markdown/names/references.ts` has this rule for a single stream, so its core moves to `apps/native/src/sync/read/answer.ts` and both use it. The page passes whether it is in front, because the app's tabs can be mounted unseen: what nobody saw must not count as read.
   Difference to the web: the app shows the stored rows while they are still being confirmed, with `arriving: true`. The web hides them, because there they could be leftovers of another query. On the device they are the feed as of the last
   sync, and at a rock with a poor connection they are what the reader wants.

5. **Seen is saved only when it moves.** `markFeedSeen` (`apps/native/src/feed/data/save.ts`) compares with `user_settings.seen_up_to_event_at` and does nothing when that is as new. Otherwise every visit offline would queue a write. `READ_STATE` already keeps it out of the count of unsent changes.

6. **A reaction shows at the tap, and the last tap wins.** The bar works out the wanted emoji from the chips it draws, and these follow the statement only after some time. Two quick taps would both see the old
   chips: the second one would be lost, or take back the wrong emoji. So the hook keeps the wanted emoji per event and draws it with the shared `withOwnEmoji`, as the web does. The saves of an event run one after another. A save that fails takes back only its own wish, never a newer one.
   After a save the window is read once more. The wish is marked as saved in the same render, so the next answer has it and ends it, whatever it says: waiting until both agree could last forever, for example when the server has refused in the meantime.
   `saveReaction(db, account, eventId, emoji | undefined)` turns the wish into `reactions.toggle` with `on`: true with the new emoji, or false with the one the device holds when the save runs. When the server refuses, the next sync puts the old state back, and the app's
   notice says that a change was not saved. The notice does not name the reaction, as for favorites today.
   A save that fails on the device itself is thrown on, so it is reported as any other error of the app; nothing else would show it.

7. **What the hook answers.** `useFeed({ inFront })` returns `state` (`loading`, `failed`, `notDownloaded`, `empty`, `shown`), `views` (`EventCardView<FeedEntity>[]`, density `mixed`), `arriving`, `newCount`, `hasMore`, `cut` (the list ends at the horizon: `windowAnswer` was not `complete`; there may be older ones on the server), `loadOlder`,
   `acknowledge`, `react(eventId, emoji | undefined)`, `failed` (the last read failed, also while older entries show) and `retry`. The decisions sit in plain functions, the pages and marks in `apps/native/src/feed/data/feed.ts` and the wanted emoji in `wishes.ts` beside it, wired by `useWishes.ts`. The hook only wires them.

## Risks / Trade-offs

- The statement builds up to 50 nested cards, and any change to one of its tables runs it again, on a phone. Measured on the Pixel before the pull request, with the time of the first read and of one after a reaction, in a build without development checks if the debug build is slow. A write to any of the 16 tables also gives new rows when nothing in them changed, so a burst of a sync is measured too. Over 200 ms: a smaller first page. If only the mapping and drawing is slow, `useQuery`'s `rowComparator`. The measurement showed exactly that, so both reads have one, and the hook holds the entries with `useMemo` while no row has changed.
- `loadOlder` ends at the horizon. `cut` lets the page say so.
- An edit that is added to an older event gives it a new time, so it leaves the window and counts as new. This is the web's behaviour.

## Checks against what exists

| Needed                     | Checked                                                                                                                       | Used                                                 |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Live reads                 | `useQuery` of `@powersync/react`, TanStack collections, `useRead` in the app                                                  | `useRead`                                            |
| Paging                     | `useInfiniteQuery` (needs TanStack Query, not in the app), a growing limit                                                    | A growing limit, as on the web                       |
| Whether the page is seen   | `useIsFocused` of Expo Router, `AppState`                                                                                     | Both, combined by the page                           |
| Showing a reaction at once | The queue's own local write (too late for a second tap), React's `useOptimistic` (needs a transition that ends with the read) | The wanted emoji, drawn by the shared `withOwnEmoji` |

## Motion

Nothing is visible, so nothing moves.
