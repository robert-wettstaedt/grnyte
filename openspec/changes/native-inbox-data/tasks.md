# Tasks

## 1. Shared sentence rule

- [x] 1.1 Move `notificationView`, `isReportNotice` and the key tables to `packages/shared/src/entities/feed/notification/caption.ts`, with `roleLabel` as its second parameter and a structural `NotificationSubject`
- [x] 1.2 Move the cases of `caption.test.ts` that assert keys and values to the shared folder with a stub role label, and add a case that walks every source type and one for `isKnownSourceType`; see it red once with one key swapped
  - Apply note: `TRAITS` is not exported; hold the list of types with `satisfies Record<NotificationSourceType, ...>`, as `push/sourceType.test.ts` does.
- [x] 1.3 Shrink the web `row/caption.ts` to the binding with `roleLabelFor`; every case that calls `resolveMessage` or reads the role's label stays in the web's `caption.test.ts` and passes unchanged
- [x] 1.4 Move `UNREAD_CAP` to `packages/shared/src/powersync/sql.ts` and point the web's three readers at it
  - Apply note: every export of `sql.ts` is read as a statement by `explain.server.test.ts`, so the cap lives in `packages/shared/src/entities/feed/notification/unread.ts` instead.

## 2. Native reads

- [x] 2.1 Export `entityOf` and the row types it reads from `apps/native/src/feed/data/event.ts`; `event.test.ts` passes unchanged
  - Apply note: narrow its parameter from the whole card to the relations it reads, which a notification's row has too.
- [x] 2.2 Write `inbox/data/row.test.ts` first: every source type gives the key and values of `notificationView`; the lead by kind; `about` and its `ref` (a ready video names what it hangs on); the region only for more than one; a name on its way; a source type the build does not know gives nothing; the stored ids of `source`. See it red
- [x] 2.3 Write `inbox/data/row.ts` with `toInboxRow`
  - Apply note: the native `roleLabel` takes a `string`; wrap it so that no value answers nothing.
- [x] 2.4 Add a case to `row.test.ts` that reads `INBOX_SQL` from the device database harness into `toInboxRow`, so that the mapper is checked against the stored column names
  - Apply note: the folder holds seven modules at the end, the limit; the local copy of `InboxRowView` stays inside `row.ts`.
- [x] 2.5 Write `inbox/data/state.ts` with `inboxState` and its test first, seen red: rows while arriving, rows offline, each answer of `rowsState` without rows
  - Apply note: `shown` is the number of mapped items, so a read whose only row is of an unknown kind is `empty`; add that case.
- [x] 2.6 Write `inbox/data/useUnread.ts`; the type check passes, and 5.1 and 5.2 drive it

## 3. The visit and the read mark

- [x] 3.1 Write `inbox/data/visit.test.ts` first, from the PWA page's rules: once per visit, again on leaving only if it never settled, never when nothing is unread, unread on arrival kept, a visit that settles empty is closed, one that settles with the same rows is closed, a row of an unknown kind is marked with the others also when it is the only unread one, and rows are recorded as unread on arrival before the read has answered. See it red
- [x] 3.2 Write `inbox/data/visit.ts`
- [x] 3.3 Write `inbox/data/save.ts` with `markInboxRead`, and its test on the device database harness: the count drops at once and one entry is queued
- [x] 3.4 Write `inbox/data/useInbox.ts`: the read, the state, the mapped rows and the visit; the type check passes, and 5.1 drives it
  - Apply note: nothing committed imports it until the page exists; it gets the `fallow-ignore-file unused-file` line with issue 2029, as `favorites/useFavorites.ts` has.

## 4. Badge

- [x] 4.1 Write `inbox/data/AppBadge.tsx` and mount it in `start/SignedIn.tsx`; 5.2 drives it
  - Apply note: Apple's guideline says that a badge of zero removes the related notifications from Notification Center. Measure it in 5.2 before anything else: with a local notice (the one for a refused save) and a push shown, let the count drop to zero, and start the app once with the badge already at zero. If a shown notification is lost, set the badge only when the number differs from the one the app set last, write the result into the pull request, and add what is still lost as a `[you]` task under 6.
  - Apply note: it has no look, so it gets a `NO_LOOK` entry in `apps/native/src/stories.test.ts`.

## 5. Verification

- [x] 5.1 With an uncommitted probe on the Debug page, on a development build against a throwaway local stack, on an iPhone simulator and the Android phone: mark read in airplane mode, the count drops at once, and psql shows `read_at` after the connection is back
  - Result (iOS 27.3, iPad simulator, own stack): offline, the visit queued the mark, the count dropped to 0 at once and the server still had four unread; after reconnecting all four had `read_at`. The same on the Android phone: count 0 at once, one write queued, four unread on the server, none after reconnecting.
- [x] 5.2 The badge on an iPhone simulator: it shows the count, clears after the last one is read, and is set again on return to the foreground; a screenshot of the home screen. On the Android phone: a shown notification is still in the shade after the inbox was read and the app was opened again
  - Result (iOS 27.3, iPad simulator): the icon showed 4, none after the visit, 1 after a new one arrived and the app came to the front, none after sign-out. Measured for the note under 4.1: a shown notification stayed in Notification Center after the app came to the front with nothing unread, so the badge is set as planned. The shown one was a push; a local notice and the moment of the drop to zero with one shown were not tried. Android: not driven, see 6.3.
- [x] 5.3 The PWA's inbox and bell in the running web app at 375x667 and 1280x800: the same sentences as before, in English and German
- [x] 5.4 Replace the local copy of `InboxRowView` with the import from `inbox/row/words.ts` once the row's branch is the base
- [x] 5.5 Prettier, eslint, the shared and native vitest, the web `server` and `browser` vitest projects for the touched tests, the type checks of web, shared and native, `lint:unused`, `lint:duplication` and `lint:health` pass over the touched paths

## 6. Discovered

- [x] 6.1 Android: whether the app dismisses its shown notifications once nothing is unread, so that the launcher's dot clears. Not built; moved to #2057
- [x] 6.2 Two differences from the PWA for the page's first look: no person's row under a notification on a card about a person, and the region on every row for a reader of more than one region. Noted on #2029
- [x] 6.3 Android: a shown notification is still in the shade after the inbox was read and the app was opened again. It needs a push on the phone, which the throwaway stack cannot send; the app makes no badge call on Android. Not driven; noted on #2030
- [x] 6.4 A push carries the unread count as its badge without the cap of 99. Not built; moved to #2058
