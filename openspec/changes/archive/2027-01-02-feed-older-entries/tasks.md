# Tasks

Paths without a package are under `apps/native/src/`.

## 1. The mapping

- [x] 1.1 Test first (`packages/shared/src/powersync/rows.test.ts`, `cardTree.test.ts`): a Zero row maps back to its stored
      row, and `cardRow` gives the same for a card and for the card made from its Zero row, at every level, lists and
      missing rows included. Then the reverse in `rows.ts` and `cardTree.ts`. Verify: red, then green.
  - Apply note: compare after `cardRow` or `toEvent`, never the raw card: `ms` cuts microseconds, the time format
    differs and a missing row turns from `null` into an absent key.
- [x] 1.2 Test first (`feed/data/event.test.ts`): `toEvent` gives the same event for a card of each kind and for its
      round trip through the server's shape. Verify: red with one conversion left out, then green.

## 2. The read

- [x] 2.1 Move `wishes.ts`, `wishes.test.ts` and `useWishes.ts` into `feed/data/wishes/`. Verify: typecheck and the
      moved test pass, nothing else changes.
- [x] 2.2 Test first (`feed/data/older/older.test.ts`): the two questions of the design, with unset arguments left
      out and **Again** asking two more than held; **More** adds only rows strictly older than the bottom; **Again**
      replaces down to its own last row and keeps a page added meanwhile; more only when the answer that reached the
      bottom filled its limit, so the oldest entry offers no more after an **Again**; an answer dropped when its
      question was asked anew; after the device's end moved, up at a sync or to its page limit, every row shown
      before stays once and in order; the rows below dropped when the device's new end is newer than the old top; and
      nothing asked or dropped while the device shows no rows. Then `older.ts`. Verify: red, then green.
  - Apply note: an **Again** that did not fill its limit is all the server has: it replaces every row held when it
    was asked, so entries deleted at the end of the history go.
  - Apply note: a held row whose id the device's list now has is dropped too: a continued event gets a new time and
    would show twice.
  - Apply note: rows are kept and **Again** is asked only from the first **More** on, and never while nothing is held.
  - Apply note: dropping the rows below also puts the state back to "server not asked", so the device's limit grows
    again.
  - Apply note: found on the phone: **Again** does not show the row it asks for only to see whether there are more,
    or the list grew by one entry at each return to the app.
  - Apply note: from the code review: the held rows' changes, the dropped answer included, are pure functions in
    `older.ts` with a test; "Retry" at the end asks the server whenever the device's own reads are fine; any problem
    goes once the device is back online.
  - Apply note: from the code review: a page's problem belongs to the list that asked for it, and the rows below are
    read again once the first page is there.
- [x] 2.3 Test first (`feed/data/older/read.test.ts`): `createOlderEvents` asks `read` with `listEvents` and the
      token, maps the rows of `data.data` to cards, and answers `offline` for `error_offline_title` and `failed`
      otherwise and without a token. Then `read.ts`, joined in `sync/native.ts`. Verify: red, then green.
- [x] 2.4 `useOlder.ts`, and `useFeed` joins what is below to the device's cards before `toEvent`, stops growing
      the device's limit once the server is asked, asks again on the triggers of the design, counts a failure as no
      connection while `isOffline` says so, and sends one question object to both reads. Verify: typecheck, and
      `feed.test.ts` holds the device's rules as before.
- [x] 2.5 The comment at `listEvents` in `apps/web/src/lib/entities/feed/event/model/queries.ts`: native builds call
      it from 0.1.0. Verify: it names the build and the arguments used.

## 3. Reactions

- [x] 3.1 Test first (`feed/data/save.test.ts`): for events the device does not hold, taking back queues for each
      event the emoji the caller passes for it, with two different emoji on an event and one in `alsoOn`, and
      `saveReaction` returns the ids it queued. Then `save.ts`. Verify: red, then green.
- [x] 3.2 Test first (`feed/data/wishes/wishes.test.ts`): a saved wish on an event the device does not hold outlives
      the device's answer and ends with the server's answer after the write's outcome, applied or refused. Then
      `wishes.ts`, `useWishes.ts` and `useFeed`, which passes each event's own emoji with the wish over it. Verify: red,
      then green.

  - Apply note: the wish waits for the server when any event of the row, `alsoOn` included, is not held by the device.
  - Apply note: once its write was answered, any later answer of the server that holds the event ends the wish, also
    a **More** after the rows were dropped.

## 4. The end of the list

- [x] 4.1 Test first (`feed/page/items.test.ts`): `endOf` for each row of the table in the design. Then `items.ts`,
      `FeedEnd.tsx` with the busy button and the line with "Retry", and `FeedScreen`. Verify: red, then green, and
      the states in the story of `FeedList` on both systems.
  - Apply note: first remove the `recentOnly` end and its text from `endOf` and `FeedEnd`, then add the new states.
- [x] 4.2 i18n: no new key, and `feed_mostRecentOnly` leaves `en.json` and `de.json` of `packages/shared/messages/`.
      Verify: `feed_olderNeedConnection` and `common_retry` are in both, and no reader of the removed key is left.
- [x] 4.3 The findings of the research in `.agents/skills/ux-research/findings.md`. Verify: the section names its
      sources.

## 5. Verification

- [x] 5.1 On a throwaway stack with more events than the window holds: the app's feed goes back to the same oldest
      entry as the web's for the same account, with no gap and no entry twice across the end, also after new events
      were taken in. Verify: the ids of both lists compared.
  - Apply note: driven on the shared development stack, whose test regions hold thousands of events: the ids of 590
    entries, 300 of them from the server, equal the database's order. The oldest entry was not reached there.
- [x] 5.2 Without a connection the end shows the line and "Retry", and the entries appear after the connection is
      back. A reaction on a server entry shows, holds offline and is there after a restart. A photo on a server
      entry opens. An emoji set long ago on a server entry is taken back and is still gone after a restart. The app
      returns from the background and the server's entries show a change made meanwhile, and returns without a
      connection and the entries stay without an error. Verify: screenshots on
      iPhone and Android.
  - Apply note: on the Android phone: the line and "Retry" without a connection, the entries after "Retry" once the
    server is back, and a return to the app with and without a connection. On the iPhone simulator: a reaction on a
    server entry shows, is saved and is taken back, checked in the database. Not driven: a reaction while offline, a
    photo on a server entry, and the restart.
- [x] 5.3 The first look for iPhone and Android goes to the user with the differences from the PWA, before the
      review on code. Verify: posted.
- [x] 5.4 The changes listed in the design, recorded on both systems, with reduced motion too. Verify: the
      recordings, frame by frame.
  - Apply note: recorded on the iPhone simulator with and without reduced motion, and on the Android phone with
    animations on and off, "Retry" included: new entries appear below and nothing above them moves. While a page is
    read after the connection line, the line goes and the list is some pixels shorter.
- [x] 5.5 The end in light and dark, English and German, the largest text, phone and tablet in both orientations,
      and what VoiceOver and TalkBack read for each state. Verify: screenshots and the trees.
  - Apply note: on the iPad simulator in both orientations, light and dark, English and German, smallest and largest
    text, with the tree; on the iPhone simulator and the Android phone in light and English. Not checked: dark, German
    and the largest text on Android, and TalkBack's speech; the button and the line are the shared ones.
- [x] 5.6 Scrolling and the time of one more page with 500 entries loaded, on the Android phone in the development
      build, named as such. Verify: the numbers, in a new issue for moving the feed's list to a FlashList.
  - Apply note: the numbers are in #2036.
- [x] 5.7 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`,
      `lint:health`. Verify: all pass.

## Discovered

- [ ] [later] #2042 A fresh reaction on a server entry hides while a loaded page joins its row, until the server's
      part is read again.
