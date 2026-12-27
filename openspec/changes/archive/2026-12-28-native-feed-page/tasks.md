# Tasks

Paths are under `apps/native/src/`. A task that names a test writes it first and sees it fail.

## 1. Subtract

- [x] 1.1 `ui/group.ts` takes the heading's two styles from `ascents/list/AscentList.tsx`, which imports them. Text style only: the indent differs, since the feed's entries start at the page's margin. Verify: typecheck, and the ascents page looks the same.
- [x] 1.2 The notices for a failed read and for nothing downloaded move from `ascents/screen/notice.ts` to a function `readNotice` in `ui/notice/readNotice.ts`, which both pages call. Verify: the test of `ascents/screen/notice.ts` passes unchanged.
- [x] 1.3 The sample links leave `app/(tabs)/feed/index.tsx`. Done on `develop` meanwhile, together with the sample forms.

## 2. Rules, no device

- [x] 2.1 `feed/page/items.ts` with `items.test.ts`: headings per day and their first letter in both languages, `last`, keys, and `endOf` for each of its answers and their order.
- [x] 2.2 `feed/card/target.ts` with `target.test.ts`, for `targetOf` and `isAscents`: one area, one block, one route, one person, a deleted one (nowhere), several rows (nowhere), no row (nowhere), an import of blocks and one whose newest event is an ascent (nowhere, and not the ascent card).
- [x] 2.3 `feed/entry/bars/bars.ts` with `bars.test.ts`: one row, no row (an invitation), a compact view, several rows with and without a reaction, a leftover bar, the reader's own event.
- [x] 2.4 `isFirstLook` in `feed/data/feed.ts` takes `away`, and `useFeed` passes it on. Verify: `feed.test.ts` with stored entries before the sync, away and at the top, and without entries.
  - Apply note: with `away` it does not wait for `answered`, or the rows of the next answer come in above the reader. The comment on it and the design's word "mark" name the new case.
  - Apply note: a function says when to take the news in alone (answered, no card under the mark, some newer), tested on a device database with 100 newer events of one kind in one region.
- [x] 2.5 The message `feed_mostRecentOnly` in `en.json` and `de.json`. Verify: the message test of `packages/shared`.

## 3. The page

- [x] 3.1 `FeedEntry` gets `onOpen`, with a story. Verify: Storybook, and the tree says it is a link.
  - TalkBack says "Link" for an entry that opens, and only the sentence for one that does not.
- [x] 3.2 `feed/entry/PlainEntry.tsx` with stories: an area, an edit, a photo with a reaction, a deleted route, an invitation. Verify: Storybook.
- [x] 3.3 `feed/page/FeedList.tsx` with stories: entries of three days, loading, empty, failed, not downloaded, each end of the list, and one with a button that adds an entry, and one that lets the first entry grow. Verify: Storybook.
- [x] 3.4 `feed/page/FeedScreen.tsx`, listed in `NO_LOOK`, and the route file renders it. The `fallow-ignore-file` lines leave `useFeed.ts` and `useWishes.ts`. Verify: the page shows the device's entries.
- [x] 3.5 New entries: `feed/page/useTop.ts`, the fade and the spring (decisions 7 and 8). Verify: recordings of the story: a press at the top, one far down, a finger that stops the scroll, an opened climb further down, and with reduced motion.
  - Apply note: iOS only reaches the top with `scrollToOverflowEnabled` (as in `useBringIntoView`). On iOS a touch ends the wait too, not only a drag; on Android a touch does not stop the scroll. The latest `acknowledge` runs on arrival. An emptied list counts as at the top.
  - Apply note: `useTop` needs the insets of the inner `SafeAreaProvider`, so the part that calls it and `useFeed` stands inside.
- [x] 3.6 `AGENTS.md` names the folder in the entry about `src/feed/`.

## 4. Show it early

- [x] 4.1 A first picture on iPhone and Android goes to the owner before the review.

## 5. Checks

- [x] 5.1 `/grnyte-verify-native`: both themes, English and German, largest text, the four layouts with a screenshot of each, reduced motion, the accessibility tree and TalkBack.
  - Seen on an Android phone: all of it. On iPhone and iPad: light, dark, the layouts. German on iPhone too, with the accessibility tree. Not checked: VoiceOver by ear, and German and the largest text on an iPad.
- [x] 5.2 Recordings of the motion on iPhone and Android, with reduced motion too.
- [x] 5.3 A place opened from the feed, on a phone and in the tablet layout of both platforms: with Explore never shown, on its first page, with a page pushed on it, and with another place open, also lowered. Each time one map, with the place shown.
  - Seen on an Android phone: Explore never shown, and the open place lowered or at full height, which comes back at half. On an iPad, upright and sideways: from Explore's first page, and with another place open. Not checked: an Android tablet, and an iPad on which Explore was never shown.
- [x] 5.4 On a throwaway stack: the first mark, a new event while the page is open, "N new", more than 100 events that arrive during the first sync while one has scrolled down, a double tap on a reaction and that it stays drawn, a start without a connection with and without entries.
  - Seen on an iPhone simulator: the mark is saved at the newest event and moves only when the news is taken in. News counts up at the top and scrolled down, and nothing moves. 128 events at once after the first sync: the list takes the first ones in by itself and offers the rest.
  - A reaction stays drawn while it is saved, and after quick taps the screen and the database agree. With the sync service stopped the stored entries show, a reaction is kept and saved, and the missed events arrive as news.
  - Without entries and without the service the app's own start screen waits, before any page. Not checked: events in the middle of a first sync, which takes a moment on a local stack.
- [x] 5.5 Compare with the web for the same account: the same entries, sentences and order down to the horizon. List each difference as fixed, on purpose or open.
  - The same 117 entries, sentences and order down to the horizon. On purpose: the phone ends there, and the web reads on from the server (#1616).
- [x] 5.6 Measure the first screen without development checks.
  - On an Android phone, without development checks but with the code from Metro: stored entries show 3.5 s after the page, 1.1 s of it for reading in the rush of the start and 1.2 s for the first draw. Each status message of the sync drew all entries again, 16 times at 0.27 s: now 2 times.
- [x] 5.7 Prettier, eslint, the tests, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.

Test first, each seen red: `items.ts`, `target.ts`, `bars.ts`, `isFirstLook` with `away` and taking the news in alone. The components have no test: stories and recordings. Removed first: the sixty temporary
rows, the sample links on the tab, and the two texts that `readNotice` takes over.

## Discovered

- [x] [blocks-PR] #1617: on Android the app crashes when one leaves the page while it still loads. An older fault in the patch of react-native-screens, which the page makes easy to reach. Merged with #1628; it needs a new Android build.
- [ ] [later] #1618: on Android an entry's sentence is cut off when the display size changes while the app runs, until a restart.
- [ ] [later] #1619: on an iPhone the title stays small after "N new" went to the top.
- [ ] [later] #1620: TalkBack says "index" when a tab opens.
