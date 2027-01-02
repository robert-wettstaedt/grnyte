# Tasks

## 1. The list takes any dated rows

- [x] 1.1 Take "before" pictures of the `FeedList` stories `Days`, `Empty`, `Loading` and `Older` on the iPhone simulator and the Android phone, kept for 1.3
- [x] 1.2 Make `listItems` and `FeedList` generic over `{ createdAt, id }`, with an optional `header`, `end` and `list`; extend `items.test.ts` first with rows whose id is a number; verify it was red, then `npx vitest run src/feed` and the typecheck pass
- [x] 1.3 Verify the feed is unchanged: the "after" pictures of 1.1 are identical (`magick compare` prints 0, the clock aside)

## 2. The page

- [x] 2.1 Write `inbox/page/leads.test.ts` and see it red: for each source type where the sentence leads (a decision, a report, a ready video with and without its file, an event, nothing) and where the thing leads (area and block on the map, route, ascent, gone); add `fileId` to `InboxItem.source` with its case in `row.test.ts`
- [x] 2.2 Write `leads.ts` and add the gaps to `ui/gaps.ts`; verify 2.1 passes and one mutation per rule turns it red
- [x] 2.3 Write `InboxList.tsx`, `InboxScreen.tsx` around it (in `NO_LOOK`), and a story of `InboxList` for every state: rows over several days, unread beside read, loading, empty, failed, not downloaded, the offer above rows, above the empty notice and above placeholders, a row that arrives at the top and while scrolled down; verify `src/stories.test.ts` passes and each story was opened on both systems
- [x] 2.4 Mount `PushSetup dismissible` in `push/PushOffer.tsx` with its leave; verify in a story that "Not now" fades it out and the rows move up, and in `push.test.ts`, red first, that any answer retires it, also where the system would ask again, and a question that never came up does not
- [x] 2.5 Add the route `feed/notifications`, its address in `+native-intent.ts`, and its cases in `start/links.test.ts` and `start/routes.test.ts`, red first; verify both pass for both systems

## 3. The way in

- [x] 3.1 Write `InboxButton` for both systems and mount it in the Feed page; the count's texts in `inbox/way/count.ts` with `count.test.ts`; verify the badge and what a screen reader says in the running app (a top bar has no story)
- [x] 3.2 Show the dot: `inbox/way/useFeedDot.ts` and `NativeTabs.Trigger.Badge` on iOS, `unread` on Android's `TabItem` with stories for the pill and the rail; verify no tab changes its width
- [x] 3.3 The dot on iOS stays: the user said yes on 2027-01-02

## 4. Looking at it

- [x] 4.1 Pictures of every state on the iPhone simulator and the Android phone, of the bell and of the tab's dot, with the list of differences from the PWA; posted in the thread before the code review
- [x] 4.2 Record the offer leaving, a row arriving at the top and further down, and the dot and count going, on both systems and with reduced motion
- [x] 4.3 Drive the running app on both systems: reading clears the bell, the dot and the iPhone's app badge; the same offline; a first refusal and a dismissal keep the offer away after a restart; a cold start on `/notifications` by the app's own scheme; a press on every kind of thing and sentence
- [x] 4.4 Run `/grnyte-verify-native` over the page, which stands in for the browser sizes of the sweep: the four layouts with a screenshot each, dark, German (with the row's checks left from #1284: German and landscape on Android, the tablet), smallest and largest text, the foldable, both screen readers, errors and warnings

## 5. Docs and the sweep

- [x] 5.1 Update `src/inbox/` in `apps/native/AGENTS.md` and write `.agents/skills/ux-research/findings/2029-inbox-page.md`; verify prettier passes on the first
- [x] 5.2 Note on #2030 and on the issues of the event, notice and moderation pages which gap each one removes; verify each note shows on its issue
- [x] 5.3 Over the touched paths: prettier, eslint, the touched tests, `npm run check -w @grnyte/native`, `lint:duplication`, `lint:unused`, `lint:health`, full runs through the check slot; `npx expo export` for both systems resolves every import

## Discovered

- [x] The offer came in half scrolled away: keep the place only while the list is scrolled down; verified in the app on the iPhone and the phone
- [x] On Android the rows jumped when one arrived while scrolled down: no row motion while the place is kept; verified frame by frame in a recording
- [x] A link to `/notifications` in the running app left no way back: navigate `withAnchor`; `routes.test.ts` red first, verified on the iPhone
- [x] A link to the inbox laid a second set of tabs over an open form (review): `dismissTo`, `routes.test.ts` red first
- [x] "Not now" after a small scroll left a gap above the rows on iOS (review): the place is not kept from when the offer leaves until the next drag; seen on the iPhone scrolled by 35 points, where the position no longer changes
- [x] The offer's two buttons wrapped on a small iPhone, and in German (asked by the user): a shorter label, the full one for screen readers; verify in both languages on the small iPhone
- [x] After "Discard changes" the form stayed over the inbox: the guard repeats the step without naming the form as its source, in `useLeaveGuard.ts` for every `dismissTo`; the link, Close, back and a route link are seen on Android, the inbox link on iPhone; Cancel and the swipe are seen on a tablet and a small iPhone
- [ ] [later] #2096 A row for the person in events and notifications, once the app has a page for other people (asked by the user)
- [x] A link to the inbox took the place of the feed's first page when that was in front (review): `unstable_requiredScreensBelow`, driven on the iPad
- [x] Rows that got shorter while the place was kept left a gap above them on iOS (review): `useTop` goes to the end of the rows when the old place is gone, driven on the iPad and a small iPhone with a smaller text and a turn
- [x] VoiceOver did not hear about the dot on the Feed tab (review): the tab's label says the count, as on Android
- [ ] [later] #2102 The feed's large title stays over its rows on the iPhone, already on the base of this change
- [x] Near the top a turned phone could send the inbox to its last row (review): `feed/page/kept.ts` with a test seen red, driven on a small iPhone
- [x] The offer's buttons stayed under the bar while their card scrolled away (review): `ignoreSafeArea` on the shared `ActionButton`, driven on the foldable
