# Design

## Context

See `proposal.md` for the why. What shapes the approach:

- `useFeed` (`apps/native/src/feed/data/useFeed.ts`) reads `EVENT_WINDOW_SQL` from the device: a synced stream read,
  live. `pageOf` says `cut` when the list ends at the horizon. Its cards are JSON strings with the stored column names,
  which `toEvent` (`feed/data/event.ts`) parses.
- The server's `listEvents` (`apps/web/src/lib/entities/feed/event/model/queries.ts`) is ordered like the device's
  statement (`createdAt` desc, `id` desc), hides the same bulk-import rows and takes `upTo`, `limit`, `regionFk` and
  `category`. Its rows have Zero's shape: camelCase, times as epoch ms, booleans, parsed JSON.
- `cardRow` (`packages/shared/src/powersync/cardTree.ts`) maps a stored card to that shape through `EVENT_CARD` and
  `zeroShapes`. The web's feed test already holds the two equal over the same data.
- `createContributions` (`apps/native/src/profile/contributions.ts`) is the model of a native server read: the `Api`
  of `auth/api.ts` plus the session's token, joined in `sync/native.ts`. The API answers `error_offline_title` when
  the call gets no answer within 15 s.
- A reaction is a queued write (`saveReaction`, a mutator through the device's queue). `useWishes` shows it from the
  tap until the device's read has read it back.

Checked before building by hand: PowerSync has no server read of its own, a synced stream cannot page past its
window without holding the rows. `@tanstack/react-db` is in the app for live collections and has no paged remote
read. A query library (`@tanstack/react-query`, SWR) would be a new dependency for one call, whose paging, cache and
retry we would still have to tie to the device's moving end. One small hook over the existing `Api` is less.

## Goals / Non-Goals

**Goals:** the requirements in `specs/sync/local-feed/spec.md`, and one object that carries the feed's question to
both the device and the server, so that #1993 adds a filter in one place.

**Non-Goals:** a cache of the server's entries, automatic loading while scrolling, any change to cards, and any
change on the server.

## Decisions

### 1. A server read, below the list's last entry

The device's part stays a synced stream read. Below it is a server read of `listEvents` through
`POST /api/app/v1/read`. It starts when the device's list ends at the horizon (`cut`) and the reader asks for older
entries. From then on the device's page limit no longer grows, "Load older" asks the server, and the server's state
decides what the end of the list shows, whatever `pageOf` says later.

The hook holds the rows below the device's last entry, and asks two questions that do not depend on each other:

- **More**, on "Load older": `upTo` the last row on screen, one page (`PAGE_SIZE`, 50) and one more, since `upTo`
  includes the row it names. The answer is added at the bottom, without any row that is not strictly older than the
  bottom row at that moment. The device's end plays no part, so a sync or a return to the app never costs the page.
- **Again**, when the rows below may be stale (Decision 2): `upTo` the device's last entry, with a limit of the rows
  held below plus two: the entry it names, and one to see whether there are more. The answer replaces the held rows
  down to its own last row. Held rows older than that stay, so a page that **More** added meanwhile is not lost.

There are more when the answer that reached the bottom filled its limit. Arguments that are not set are left out,
never `null`. An answer is dropped when the same question was asked anew meanwhile, or the rows below were dropped.

_Alternative:_ read the whole list from the server as the web does. It would send the device's entries over the
wire too and lose their live updates. _Alternative:_ read everything below again with a growing limit on every
"Load older". Simpler, but each page costs more than the one before, and a slow connection then ends in the 15 s
limit of the API.

### 2. The device's end moves, nothing is lost

The device's last entry is not fixed. The horizon in `EVENT_WINDOW_SQL` is computed over every flagged row before
the mark applies, so it moves with each sync, also for events that still wait behind the pill, and the list can end
at its page limit instead of the horizon when newer rows come in above.

So the hook keeps what it showed. When the device's list changes, the rows below become the part of the list shown
before that is strictly older than the device's new last entry, whether a row came from the device or the server. A
row the device drops stays, and a row the device now shows itself is not shown twice. Then the hook asks **again**.
Until the answer arrives, and if it fails, the kept rows stay.

This joins up only while the device's new last entry is not newer than the top of the list shown before. After a
long absence the sync can bring more than the device's page shows (`isOutrun` then moves the mark), and events nobody
has seen lie between the new list and the old one. Then the rows below are dropped: the list starts anew at the top,
ends at the window again and offers "Load older". While the device's read has no rows to show, nothing is asked and
nothing is dropped.

**Again** is asked after the reader's own reaction on a row below was answered, when the app comes back to the
front, when the device is online again after a read found no connection, and when the device's last entry moved. A
failed **Again** changes nothing on screen and says nothing, as `sync/server-reads` asks ("Back without signal"): the
next of these asks anew. Only a failed **More** shows at the end of the list, and "Retry" repeats it, with the
device's read.

The PWA also reads again when a change marker moves (`region_counters`). The app has no reader of the markers, and
this change adds none: new events of others move the device's end, which asks again, and a reaction of another
member on an old entry shows with the next read. The spec delta says so for the native feed.

### 3. One mapping step, the same `toEvent`

`cardTree.ts` gets the reverse of `cardRow`: a row of the server becomes a stored card, each level through the
reverse of `toZeroRow` in `rows.ts` (`bool` to 0 or 1, `ms` to an ISO time, `json` to text). The result is
serialised, so the server's entries are card strings like the device's and everything after (`toEvent`,
`groupEvents`, `viewOf`, the wishes) runs over one list. Grouping over the joined list is what makes a session that
spans the end one entry.

_Alternative:_ a second mapper from Zero's shape to the feed's event, as the web has. Two mappers for one card drift.

### 4. Where it lives

`apps/native/src/feed/data` holds seven modules. The wishes move into `feed/data/wishes/` (`wishes.ts`, its test,
`useWishes.ts`), and the new read goes into `feed/data/older/`:

- `older.ts`: the rules, tested: the two questions, what an answer adds or replaces (strictly older, in order),
  whether there are more, which answer belongs to which question, and what stays below after the device's end moved.
- `read.ts`: `createOlderEvents({ api, session })`, as `createContributions`: the call, the mapping, and the
  outcomes `cards`, `offline` and `failed`. Without a token (the key store is locked, or a renewal got no answer) it
  answers `failed`, and the hook counts a failure as no connection while `isOffline` (`sync/read/offline.ts`) says so.
  Joined in `sync/native.ts`.
- `useOlder.ts`: the state of the read for the hook, and when it asks again.

`useFeed` joins the device's cards and the server's before `toEvent`, and returns what the end needs. The feed's
question (today only the mark) is one object that feeds `windowParameters` on the device and the arguments of
`listEvents` on the server.

### 5. A reaction on an entry from the server

The save stays a queued write, offline too, with one change. To take an emoji back, `saveReaction` reads the held
one from the device's `reactions`, and queues nothing when there is none. The device holds no reaction of an entry
below the window, and `reactionQueue.apply` writes none for an event that is absent. So the caller passes, for each
event, the reader's emoji as that event shows it: from the event's own reactions (`toEvent` has them), with the wish
over them. The save takes that back when the device holds none. It is per event because a row can join several
events, and the reader can hold a different emoji on each (`joinBars` keeps one chip per person and emoji): the
server clears only the emoji it is told.

Such an entry is not in the device's read, so its wish must not end when that read answers. `useWishes` learns which
events the device holds. For the others the wish stays until the server has answered the write: the hook waits for
the outcome of the queued ids with `answerOf` of `packages/shared/src/queue/queue.ts` for up to an hour, through
being offline (unlike `forms/actions/saveQueued.ts`, which stops waiting then). After it the hook asks **again**, and
the wish ends with that answer, whatever it says, so a refused one stops showing. Until then the wish draws the
reader's own emoji over whatever the server's entry says, so it is right before and after the write arrives.
`saveReaction` returns the ids of the writes it queued for that.

### 6. The end of the list (Look)

`FeedEnd` keeps its layout: a muted line, an outlined button, centred. Two more states from the same parts:

| State              | Line                                               | Button               |
| ------------------ | -------------------------------------------------- | -------------------- |
| more on the device | none                                               | "Load older" (today) |
| more on the server | none                                               | "Load older"         |
| reading the server | none                                               | "Load older", busy   |
| no connection      | "You’re offline. Older entries need a connection." | "Retry"              |
| the read failed    | "Something went wrong" (today)                     | "Retry" (today)      |
| the oldest entry   | none                                               | none                 |

No connection is `isOffline` at the end of the window, or a **More** that got no answer. The line goes and "Load
older" is back by itself when `isOffline` was true and is false again. On a connection that is dead without saying
so, "Retry" is the way on.

"Only the most recent entries are stored on this device" (`feed_mostRecentOnly`) no longer shows: there is always a
way on. The app's `FeedEnd` was its only reader, so the key leaves both catalogues.

Effort small, deviation none: existing `ActionButton` with its `busy` state, existing texts.

| Source                                                                                                          | What it says on this                                                                                                                                                | This design                                                               |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [Apple: Loading](https://developer.apple.com/design/human-interface-guidelines/loading)                         | Show that content is loading with a system progress indicator, and let people do other things meanwhile.                                                            | Follows: the button shows it, the list stays usable.                      |
| [Apple: Progress indicators](https://developer.apple.com/design/human-interface-guidelines/progress-indicators) | Keep it moving, no label on a spinner, and when a process stalls say what the problem is and what to do.                                                            | Follows: spinner in the button, and the line with "Retry" when it stalls. |
| [Material 3: Progress indicators](https://m3.material.io/components/progress-indicators/guidelines)             | Under 200 ms no indicator, up to 5 s a loading indicator. A circular one can sit in a button while its action runs. For more items, show it where they will appear. | Follows: in the button, at the place where the entries appear.            |
| [NN/g: Infinite scrolling](https://www.nngroup.com/articles/infinite-scrolling-tips/) (web)                     | A "Load more" button avoids the false end and keeps the end of the page reachable.                                                                                  | Follows: the button stays.                                                |
| [NN/g: Error messages](https://www.nngroup.com/articles/error-message-guidelines/) (web)                        | Say plainly and precisely what is wrong and how to resolve it, and protect the person's effort.                                                                     | Follows: the reason, the way on, and what is shown stays.                 |

Alternatives: (B) load automatically on reaching the end: effort medium, deviation none, but it changes how the
device's pages load too and hides the end (NN/g above). (C) a toast for the missing connection: small, but it goes
away and leaves an end without a reason. Chosen: the table above (A).

## What a person can see change

| Change                                                           | How it moves                                                                                                               |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| "Load older" becomes busy and back                               | `ActionButton`'s own busy state, as on every form                                                                          |
| Older entries appear below                                       | as the device's pages today: no fade for what is older than the first entries, the list's layout spring moves the end down |
| The end changes between button, line with "Retry" and nothing    | no motion of its own: it stands below the fold of what was just read, and the list's layout spring places it               |
| An entry joins the group above it when the server's part arrives | the list's layout spring, as when a device page extends a group                                                            |
| A reaction on a server entry                                     | the chip's own motion, unchanged                                                                                           |

With reduced motion `useLayoutMotion` already drops the spring.

## Differences from the PWA

1. Past the window the PWA switches the whole list to the server's rows. The app keeps the device's rows above and
   reads only the part below. To see: in the device's part a deleted place or a person who left shows as deleted or
   without a name, in the server's part by name, as `sync/local-feed` already accepts for device cards.
2. Offline the PWA shows the line without a button. The app shows the line with "Retry", because `isOffline` can
   lag behind a connection that is back. On purpose: a question for the first look.
3. The PWA reads its server rows again when a change marker moves. The app does not follow the markers: a reaction
   of another member on an old entry shows with the next read (Decision 2). On purpose: a question for the first look.
4. After a long absence with more new events than one page shows, the app's list starts anew and ends at the window
   again (Decision 2), where the PWA keeps its server rows. On purpose: a question for the first look.

## Risks / Trade-offs

- [The server's row and the stored card drift] → the reverse mapping reads the same `EVENT_CARD` and `zeroShapes`,
  a test holds `toEvent` equal over a card and its round trip, and the drive reads real entries of every kind.
- [Media of entries the device does not hold] → their files come with the card. The drive opens a photo on a server
  entry. A fault there that is not in this read becomes its own issue.
- [A reaction refused more than an hour after the tap keeps showing until the next read] → accepted: the refusal
  notice of the queue still tells the person.
- [Asking again reads everything below the device's end] → only on the triggers of Decision 2, never on "Load
  older". The statement timeout on the server is 10 s, the API's limit 15 s.
- [The list is no longer bounded by the window] → `FeedList` is a `FlatList` with the list's layout spring, which
  `apps/native/AGENTS.md` ("Long lists") allows only for a list that stays short. Moving it to a FlashList changes
  how every card is laid out and moves, while the cards are being reworked (#1919), so it is not built here. Task 5.6
  measures scrolling and the time of a page 500 entries deep, and the numbers go into an issue of its own.
- [Native builds call `listEvents` from now on] → recorded at the query. Its name and arguments only widen.

## Migration Plan

None: no schema change, no backfill, no change on the server. The app change ships with the next build or update.
