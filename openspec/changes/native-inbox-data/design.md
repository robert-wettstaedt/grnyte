# Design

## Context

See proposal.md, "Why". What exists:

- `apps/web/src/lib/entities/feed/notification/row/caption.ts` holds `notificationView`. Its callers are
  `NotificationRow.svelte` and the push cron (`inbox/directed.server.ts`). It reads the web's `roleLabelFor`, and the
  moderation types only to cast what it parsed out of `metadata`.
- `packages/shared` holds `INBOX_SQL`, `UNREAD_SQL`, `NOTIFICATION_ROW`, `markReadQueue` (in `sharedQueueable` as
  `notifications.markRead`), `sourceTraits` and `eventParentRef`.
- The native feed reads a card with `useRead` and `answerOf`, maps it with `toEvent` (`feed/data/event.ts`), names
  people with `personName`, and saves through `enqueue` (`feed/data/save.ts`). A notification's row nests the same
  seven relations as a card, built by the same node builders of `cardTree.ts`.
- `apps/native/src/sync/native.ts` clears the badge on sign-out with `setBadgeCountAsync(0)`.

## Goals / Non-Goals

**Goals:** one sentence rule for both apps; the inbox's data in the native app with the PWA's rules, testable in Node.

**Non-Goals:** a screen, a list, navigation, or a new query. No new synced stream, table, column or mutator. Where a
tap on a row leads is the page's (issue 2029): this change only hands over the stored ids it needs.

## Decisions

### 1. The shared rule takes the role's label as a function

`notificationView(subject, roleLabel)` lives in `packages/shared/src/entities/feed/notification/caption.ts`.
`roleLabel: (stored: string | undefined) => string | undefined` is the only thing an app passes in. The web's
`row/caption.ts` shrinks to the binding `(subject, options) => shared(subject, (value) => roleLabelFor(value, options))`
and keeps exporting `isReportNotice` and the types, so its two callers do not change. The native app passes the
`roleLabel` of `feed/change/role.ts`, which knows the same four stored roles.

Alternative: return a role's message key and let each app resolve it. Rejected: the push cron resolves the role in the
recipient's language inside the rule today, and the params would change shape for both callers.

The moderation types do not move. The rule only reads `kind` and `name` of a removed item and `kind`, `name` and
`outcome` of a report notice out of parsed `metadata`, so the shared module types them as plain strings, and a kind it
does not know falls back to the named sentence as before.

The shared module also exports `isKnownSourceType(value: string)`, true for a key of its table. The rule has no
sentence for a type it does not know, the web resolves a missing key to the key itself, and the native `messageByKey`
throws. An installed app can meet a type a later server adds, so the native mapper leaves such a row out (decision 4).

`NotificationSubject` is declared structurally in the shared module (`metadata`, `object`, `sourceType`, `actorName`,
`objectName`, `regionName`), with `NotificationSourceType` from `push/sourceType.ts`. The web's own source type comes
from the generated Zero schema, so a value the shared traits lack still fails to compile in the web binding.

The test's cases that assert keys and values move with the rule, with a stub role label. Every case that calls
`resolveMessage` or needs the web's role label stays in the web's `caption.test.ts`, against the binding: the shared
package compiles no messages.

### 2. The cap moves beside the query

`UNREAD_CAP = 99` moves to `packages/shared/src/powersync/sql.ts`, beside `UNREAD_SQL`. The web's three readers import
it from there.

### 3. Reads: two watched queries on the device

Both are reads of synced streams, through the existing `useRead`. No server read.

- `useInbox({ inFront })` in `apps/native/src/inbox/data/useInbox.ts`: `INBOX_SQL`, answered through
  `answerOf(status, INBOX_STREAMS, openedAt)` with the PWA's streams (`inbox`, `guidebook`, `region_activity`, `media`,
  `members`). It returns `rows: InboxItem[]` (decision 4), `state` and `retry`.
- `useUnread()` in `useUnread.ts`: `UNREAD_SQL` with `UNREAD_CAP + 1`. It returns the number of rows, or `undefined`
  until the `inbox` stream has arrived on the device (`useSynced('inbox')`) and the read has answered. The reader caps it.

`state` is `inboxState(read, answer, shown)` in `inbox/data/state.ts`, a pure function on the existing `rowsState`
(`sync/read/missing.ts`), which does not change. With rows it is `arriving` while `answerOf` says `arriving` (newer
ones may be on their way) and `answered` otherwise, also offline. Without rows it is what `rowsState` says: `loading`,
`failed`, `empty` or `notDownloaded` (offline on a phone that never synced), the last as in the feed.

### 4. The mapper reuses the feed's entity builder

`InboxRowView` belongs to the row's change (issue 1284), in `apps/native/src/inbox/row/words.ts`, and is not on
`develop` yet. As that change ships it:

```ts
type InboxLead =
  | { kind: 'person'; name: null | string | undefined } // undefined: on its way; null: can no longer be named
  | { icon: 'award' | 'flag' | 'trash'; kind: 'symbol' }
  | { file: MediaFile; kind: 'video' }
interface InboxAbout {
  entity: FeedEntity | undefined // absent once the thing is gone
  ref: { id: string; type: 'area' | 'ascent' | 'block' | 'route' }
}
interface InboxRowView {
  about: InboxAbout | undefined
  createdAt: number // epoch ms
  id: number
  lead: InboxLead
  region: string | undefined
  sentence: {
    key: MessageKey
    params: { actor?: string; count?: number; name?: string; region?: string; role?: string }
  }
  unread: boolean
}
```

`toInboxRow(row, context, unread)` in `inbox/data/row.ts` maps one parsed row of `INBOX_SQL` to an `InboxItem`, or to
nothing for a source type this build does not know:

```ts
interface InboxItem {
  /** What the page needs to open the row: stored ids only, no route. */
  source: {
    decisionId?: number
    eventId?: number
    commentId?: number
    regionId: number
    sourceType: NotificationSourceType
  }
  view: InboxRowView
}
```

- `sentence`: `notificationView` with the actor's name from `personName` (empty while on its way) and the feed's
  `roleLabel`. No `objectName` and no `regionName`, as in the PWA's row.
- `lead`: a symbol for the anonymous notices, by the PWA's rule (`community_favorite` is `award`, a row with a
  decision is `trash`, a report notice is `flag`); the file for a ready video whose file still exists; else the person,
  `undefined` while the name is on its way and `null` for someone who left or was deleted.
- `about`: none for the `row: false` types, for a notification about a person and for one without an object. The
  person is a difference from the PWA, which draws a person's row under a comment, reply, mention or reaction on a
  card about a person: the row's type has no place for a person. It is a question for the user at the page's first look. Its
  `ref` is the rule's `ref`, and for a file what the file hangs on (`eventParentRef`). Its `entity` comes from the
  feed's `entityOf`, which `feed/data/event.ts` now exports, with its parameter narrowed to the relations it reads,
  together with those row types; the ascent's files are empty, as in the PWA.
- `region`: the region's name only when the reader is in more than one region. The PWA names the region only on a row
  with nothing under its sentence, because its entity row carries the region in its crumbs; the app's `FeedEntity` has
  no region, so here every row of such a reader names it. Also a question for the page's first look.
- `unread`: handed in by the visit, not `read_at`.

`context` is the feed's `EventContext`: `membersSynced` and the regions' names. `unread` is its own parameter.

Alternative: a second builder for a notification's entity. Rejected: the nested rows are the same, and two builders
would drift.

Until the row's change is merged, `row.ts` cannot import `InboxRowView`. This change is built on the row's branch once
its pull request is open, and rebased onto `develop` after it merges. Until then the type is a local copy that is
deleted before the pull request opens.

### 5. The visit's rule is a pure module

`inbox/data/visit.ts` holds the PWA page's rule without React, so that Node tests it:

- `seen(visit, rows)`: adds every unread row's id to the visit's "unread on arrival". It asks nothing of the read, as
  the PWA's page records them in an effect of its own.
- `shown(visit, rows, settled)`: answers `upTo`, the newest row's `created_at` in floored epoch ms, when the visit is
  open, a row is unread and `upTo` is newer than what the visit sent. Once `settled` it closes the visit for further
  marks, also when there are no rows, as the PWA closes on an answered empty inbox.
- `left(visit, rows)`: the same answer once more, only for a visit that never settled.

`rows` are the stored rows of the read, before the mapper leaves out a kind this build does not know. Such a row is
marked with the others, or it would keep the count above zero with nothing in the inbox to explain it. The main spec
already marks rows the visit did not show, those past the newest 50.

`settled` is `answerOf(...) === 'answered'` and the read has answered since, the pair the feed's `isFirstLook` asks
for: when a stream reports synced, the watched query still holds its older rows until `useRead` has read again, and a
visit closed on those would leave the rows that land a moment later unread.

While `inFront`, `useInbox` runs `seen` on every change of the rows, and `shown` on every change of the rows or of
`settled` while `answerOf` says `arriving` or `answered`. It runs `left` when `inFront` ends or the hook unmounts.
Offline on a phone whose streams never all arrived, `answerOf` says `unanswered`: the rows still show as new, and
`left` marks them. A new visit starts empty. `inFront` exists because a tab can be mounted unseen, as in `useFeed`.

The write is the existing mutator through the device queue: `markInboxRead(db, account, upTo)` in `inbox/data/save.ts`
calls `enqueue(db, 'notifications.markRead', markReadQueue, { upTo }, account)`, beside the feed's `markFeedSeen`. No
remote function.

### 6. The badge is a component without a view

`AppBadge` in `inbox/data/AppBadge.tsx` renders nothing and is mounted in `start/SignedIn.tsx`, inside the database's
provider. On iOS it calls `setBadgeCountAsync(Math.min(count, UNREAD_CAP))` when `useUnread()` changes and when
`AppState` turns `active`, and does nothing while the count is `undefined`. On Android it does nothing at all.
Sign-out keeps its own clear in `sync/native.ts`.

Checked in the installed `expo-notifications` 58.1.11 before building by hand. On iOS `setBadgeCountAsync` sets the
number if the badge permission is granted. On Android a count above zero goes to `ShortcutBadger`, which only some
launchers answer, and a count of zero calls `NotificationManager.cancelAll()`
(`android/src/main/java/expo/modules/notifications/badge/BadgeHelper.kt`): it would take every shown notification out
of the shade on each start with nothing unread, the notice about a refused save included. Android's own mark is a dot
that follows the shown notifications, and a push already carries the count for launchers with numbers. No other
package and no native code are needed.

### Look

The only visible part is the number on the iPhone's app icon, drawn by the system. Effort small, deviation none. The
`add-native-app` design already settled that the app sets it: "The app sets the badge from the local inbox's unread
count and clears it on sign-out." A push already sets the badge to the server's unread count, which has no cap; the
app caps at 99 as the PWA's installed badge does, so above 99 the two differ until the app is opened. Alternatives: no
badge from the app (it then stays at the last push's number after reading), or a dot without a number (not available
on iOS). Recommended and built: the number, capped at 99, on iOS only.

| Page                                                                                                                      | What it says                                                                                                                                                                                            | This design                                                          |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [Apple: Notifications](https://developer.apple.com/design/human-interface-guidelines/notifications)                       | A badge shows only how many unread notifications there are. "Keep badges up to date": update it as soon as people open them. A count of zero removes the related notifications from Notification Center | Follows: set on every change of the count and on return to the front |
| [Android: Modify a notification badge](https://developer.android.com/develop/ui/views/notifications/badges)               | The launcher shows a dot while the app has a shown notification, and "there's nothing your app needs to do". A number shows only in the touch and hold menu, from the notification itself               | Follows: the app adds nothing of its own on Android                  |
| [Material 3: Badges](https://m3.material.io/components/badges/guidelines)                                                 | About badges on navigation items inside an app: at most four characters, with a + for more. Nothing on the app icon                                                                                     | Nothing to follow here; the cap of 99 fits its limit                 |
| [NN/g: Indicators, validations and notifications](https://www.nngroup.com/articles/indicators-validations-notifications/) | A badge on an app icon is a passive indicator that says where a notification applies, and clears when the person has seen it                                                                            | Follows                                                              |

Open for the user, not built (task 6.1): on Android the dot, and a launcher's number, stay while a notification is
still shown, also after the inbox was read in the app. Dismissing the app's shown notifications once nothing is unread
would clear them, and would also take them out of the shade.

## Risks / Trade-offs

- [Android] The app sets no badge there, so "Reading the last notification" of the native push spec holds on iOS
  only until the user has answered task 6.1.
- [A type this build does not know] Its row is left out and is marked read with the visit, unseen. After an update of
  the app it shows as read.
- [The row's type changes before it merges] The mapper's test pins the shape; the rebase onto the row's branch shows a
  mismatch at compile time.
- [Two requirements about the badge] The native push spec of the `add-native-app` change has one too. This change's
  requirement names when the app sets it; the archive of that change reconciles both.
- [A moved web module] `caption.ts` is not a remote file and no endpoint id depends on it.

## Migration Plan

None: no schema change, no backfill, no deploy order. The web deploy ships the same sentences.
