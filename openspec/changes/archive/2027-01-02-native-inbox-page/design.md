# Design

## Context

- The PWA's inbox is `apps/web/src/routes/(app)/notifications/+page.svelte`. Its way in is the bell in the feed's header
  with the exact count (`EventFilters.svelte`). `NavRail.svelte` and `TabBar.svelte` show a dot on Feed, and none while
  Feed is open, because two counts on one screen could disagree.
- `useInbox({ inFront })` answers `{ retry, rows, state }` and marks as read what had arrived when the
  inbox settled, or on leaving where it never settled. A row that arrives later stays unread until the next visit, as in
  the PWA (`visit.test.ts`). `useUnread()` is the count,
  at most one past `UNREAD_CAP`, or `undefined` while unknown. Both are in `apps/native/src/inbox/data/`.
- `InboxRow` draws one notification. `PushSetup` is the offer, with `cardFor` deciding when its dismissible form shows; so
  far only the temporary Debug page mounts it, without `dismissible`.
- `FeedList` (`feed/page/`) draws the feed's entries under `DayHeading`s, its placeholders, its notice and the fade of new
  entries. `listItems` reads only `createdAt` and `id` of an entry.
- `SettingsButton` is the button in a tab's header that opens a page (`TypeFilter` there is a menu): `Stack.Toolbar.Button` on iOS, a round
  `PressableButton` in `headerRight` on Android.

## Goals / Non-Goals

**Goals:** the PWA's inbox in all four layouts, every state visible as a story, no second list beside the feed's.

**Non-Goals:** see `proposal.md`.

## Decisions

### Look

The page is the feed's list with notification cards: a small title "Notifications" with the system's way back, the offer
as a dashed card on top, day headings, cards. The way in is a bell at the top right of Feed with a count, and a dot on
the Feed tab.

The way in, as shown to the user with a sketch:

| Option                                                                | Effort | Deviation | For                                                      | Against                                                        |
| --------------------------------------------------------------------- | ------ | --------- | -------------------------------------------------------- | -------------------------------------------------------------- |
| **A. Bell with the count in Feed, dot on the Feed tab** (recommended) | small  | small     | As the PWA; the system's own badges; seen from every tab | Apple reserves a tab's badge for critical information          |
| B. A tab of its own with a count                                      | medium | none      | One press from everywhere                                | The PWA has none; four tabs for a page most people open rarely |
| C. The bell alone                                                     | small  | none      | The least                                                | On Explore and Profile nothing says that something is new      |

Chosen: A, by the user on 2027-01-02, with the dot on both systems. Apple reserves a tab's badge for critical
information: the user knows that deviation and chose it.

The offer keeps its "Not now" button, as in the PWA, also by the user's choice. Its first button says "Turn on", and
"Turn on notifications" to a screen reader: with the long label the two did not fit in one row of a small phone. It is
not "Allow", which Apple rules out.

### Guidelines

| Page                                                                                                                                                             | What it says on this                                                                                                                                   | This design                                                                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| [Apple: Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications)                                                              | A badge only counts unread notifications, is kept up to date, and is not imitated. New content may be added quietly to the view that shows.            | Follows: the system's badge on iOS, from the same count as the app icon. New rows fade in at the top. |
| [Apple: Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)                                                                        | A tab's badge is for critical information.                                                                                                             | Small deviation in option A, chosen by the user.                                                      |
| [Apple: Privacy](https://developer.apple.com/design/human-interface-guidelines/privacy)                                                                          | A screen before the system's question has one button, not titled "Allow", and no way to leave it. The resources it lists do not include notifications. | Differs by "Not now": the offer is a card above a list, not a screen in the way. Named to the user.   |
| [Apple: Loading](https://developer.apple.com/design/human-interface-guidelines/loading)                                                                          | Show placeholders at once.                                                                                                                             | Follows.                                                                                              |
| [Material 3: Badges](https://m3.material.io/components/badges/guidelines) (read for #1284)                                                                       | A large badge holds a count of at most four characters, a small one is a dot, both on icons of navigation.                                             | Follows: "99+" on the bell, the dot on the tab.                                                       |
| [NN/g: Permission requests](https://www.nngroup.com/articles/permission-requests/) and [Push notifications](https://www.nngroup.com/articles/push-notification/) | Ask after people saw the value, and say what will be sent.                                                                                             | Follows.                                                                                              |
| [NN/g: Empty states](https://www.nngroup.com/articles/empty-state-interface-design/)                                                                             | Say that nothing is there and what will be, never "empty" while it still loads.                                                                        | Follows: `inboxState` knows both apart.                                                               |
| [NN/g: Skeleton screens](https://www.nngroup.com/articles/skeleton-screens/)                                                                                     | Placeholders shaped like the page for a full page that loads.                                                                                          | Follows.                                                                                              |

Other apps, read in their help: Strava's inbox is a bell at the top right of its Home tab. AllTrails and Untappd
describe only settings for notifications. Slack and GitHub are in the findings of #1284.

### Differences from the PWA's page

| #   | PWA                                                             | Native page                                                       | Kind                         |
| --- | --------------------------------------------------------------- | ----------------------------------------------------------------- | ---------------------------- |
| 1   | The bell's badge in the primary color, white on it              | The system's badge: red on iOS, Material's error color on Android | on purpose                   |
| 2   | Day headings small, bold, in capitals                           | The native feed's day headings                                    | on purpose                   |
| 3   | A notification about a person shows that person as a row        | No row, and the app has no page of a person yet                   | on purpose, known from #2028 |
| 4   | The region shows only where no thing follows                    | On every row, for a reader in more than one region                | on purpose, known from #2028 |
| 5   | The sentence opens the event, the notice or the moderation page | Says that the page is not built yet                               | until those pages exist      |
| 6   | A ready video opens its route's page with the viewer on top     | Opens the viewer over the inbox                                   | on purpose                   |
| 7   | New rows push down what one reads                               | A reader further down keeps their place                           | on purpose                   |

### Parts, and what each one extends

- **The list.** `FeedList` and `listItems` become generic over `{ createdAt, id }`, and `FeedList` takes an optional
  `header` above the rows and the notice. The end (`FeedEnd`) and the list's handle from `useTop` become optional. The
  feed passes what it passed before. A second list was rejected: it would copy the headings, the placeholders, the column
  and the motion. System options checked: `FlatList` is what the feed uses; Expo UI's `List` is for
  settings-like rows and is not virtualized.
- **Keeping the place.** `maintainVisibleContentPosition` of `FlatList`, passed by the inbox only (`keepsPlace`), since the
  feed takes new entries in by a press. It is on only while the list is scrolled down: at the top it pushed the offer,
  which comes in a moment after the rows, half out of sight. The list's own row motion is off meanwhile: on Android every
  row jumped and sprang back.
- **`inbox/page/InboxList.tsx`** (new): all that shows, from its props: `FeedList`, `InboxRow`, the notices through `readNotice`, the offer. Its stories are the states.
- **`inbox/page/InboxScreen.tsx`** (new): binds `useInbox`, `push` and the presses to it, and has the pill while newer rows are on their way. It gives the list the `view`
  of each `InboxItem`, which has `createdAt` and `id`. As `FeedScreen` it needs the account's database, so it stands in
  `NO_LOOK` of `stories.test.ts`.
- **`inbox/page/leads.ts`** (new, Node test): where the sentence and the thing of an `InboxItem` lead: a media file, a
  page, a place, a gap, or nowhere. `InboxItem.source` gets `fileId`, the ready video's file. The order is that of the
  PWA's row: decision, `content_reported` (not `report_closed`), video, event.
- **`push/PushOffer.tsx`** (new): `PushSetup dismissible` with its leave, from props.
- **`push/push.ts`**: once `request()` resolved, `enable()` dismisses the offer, whatever the answer. The permission alone cannot tell: Android would ask again (`canAskAgain`) after a first refusal, and after the person turned notifications off in its settings. The card on the settings page (#1271) is not dismissible and will still offer a second ask.
- **`inbox/way/count.ts`** (new): the count as the bell shows it ("99+") and as a screen reader says it, for both systems.
- **`inbox/way/InboxButton.tsx`** and `.android.tsx` (new): the bell, built as `SettingsButton` is. iOS:
  `Stack.Toolbar.Badge`, which is UIKit's. Android: Expo UI's `Badge` over the icon. `Stack.Toolbar` also
  exists on Android now, but brings another press effect than the gear beside it in the app.
- **The tab's dot.** iOS: `NativeTabs.Trigger.Badge`. Android: `TabItem` gets `unread`, a 6 dp dot at the icon in
  Material's error color, and the count in its label. On iOS
  `inbox/way/useFeedDot.ts` (new) says when to show it, also under a modal page.
- **`app/(tabs)/feed/notifications.tsx`** (new): the route. `+native-intent.ts` sends the web's path `/notifications` there.
  No web link reaches the app, and #1276 leaves this path unclaimed on purpose. The mapping is for a pressed notification, which carries this path (#2030); until then only the app's own scheme shows it.
  To the running app it navigates itself, with `dismissTo`, so that an open form asks before it leaves, and `withAnchor`: expo-router puts nothing below the page of a link into a tab that
  was never opened.
- **`ui/gaps.ts`**: `event-page`, `notice` and `moderation` for the sentences whose page is missing.

State: reads are the synced `inbox` stream and what it names; the one write is `notifications.markRead` through the
device queue. No server read, remote function, schema change or backfill.

### What a person can see change, and how it moves

| Change                                        | Motion                                                                                        |
| --------------------------------------------- | --------------------------------------------------------------------------------------------- |
| The inbox opens and closes                    | The system's push and pop                                                                     |
| Placeholders become rows                      | `LoadingScreen`'s swap, as in the feed                                                        |
| A row arrives at the top                      | It fades in late while the others move down by the list's spring; at once with reduced motion |
| A row arrives while scrolled down             | None: what shows stays                                                                        |
| Unread turns read                             | `InboxRow`'s own fade, on a later visit only                                                  |
| The offer leaves                              | It fades while the rows move up by the spring; at once with reduced motion                    |
| The offer appears once the permission is read | It fades in while the rows move down by the spring                                            |
| The count on the bell changes, comes or goes  | iOS: the system's. Android: the badge fades; the number changes at once                       |
| The dot on the tab comes or goes              | iOS: the system's. Android: opacity, at once with reduced motion                              |
| Rows give way to a notice, or back            | `ContentNotice`'s fade                                                                        |
| A press on the bell, a row, a button          | Their own press effects                                                                       |

No vibration: nothing here reports the result of an action.

## Risks / Trade-offs

- [The feed's list changes under it] The feed's stories are compared before and after on both systems.
- [iOS draws the tab's empty badge as a full red circle] Seen with the first look, asked with it.
- [Open pull requests touch `feed/page/`] The changes there stay small, and the later one rebases.
- [`maintainVisibleContentPosition` and layout animations] See "Keeping the place".

## Open Questions

None that hold up the work. The way in, "Not now" and the differences from the PWA are with the user.
