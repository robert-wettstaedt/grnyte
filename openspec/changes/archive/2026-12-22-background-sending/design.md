# Design

Plan: `openspec/changes/add-native-app/design.md`, decision 5. What follows is only what that decision leaves open.

## 1. Where the rules sit

`sync/start.ts` stays the one place that owns the open database. It gains three things:

- `refused(db, intent, outcome)` in its deps, passed on from `createUploader`'s `refused` with the database.
- `remind(queued)` in its deps: called with the changes queued when the app leaves the foreground, and with `0` when an
  upload leaves none. Read marks do not count, as at sign-out.
- `background(account)` in what it returns: `start(account)`, a reconnect when the database was already open (a suspended
  app's stream may be dead), then the wait `signOut` already uses, with a longer limit. It does not call `resume()`: a
  write held for an app update is tried again when the person opens the app, which is where the update is asked for.

`sync/refusal.ts` (new, Node-tested) holds the notification's rule: nothing while the app is active; nothing for a
write refused under another one (`write_outcomes.cause`), so a group raises one notification; else the subject's line
from the entry's `describe`, or the general title when the subject is gone. `subjectLine` is shared with the temporary
notice.

`sync/native.ts` is still the one device module: it defines the background task, creates the `uploads-sync` channel
before a notification (#1283 takes that over), and maps `remind` to one scheduled notification with a fixed identifier.

## 2. Opening the refusal

A refusal is not a screen on the web: its notice shows over whatever is open and stays until dismissed. The same holds
here, so the notification needs no link: opening it opens the app, and the notice is there. The temporary notice reads
`write_outcomes` and dismisses with `settle`. It is deleted by the issue that brings the real overlays (#1270).

## 3. The task and the React tree

iOS mounts the root layout on a background launch; Android runs the task without one, and the router's entry loads a
route module only to render it. So `index.ts` is the app's entry and loads `src/sync/native.ts` before the router, and
the task reads the account from the session store itself (`guard`) and calls `app.background`. The session key is
stored readable after the first unlock, on this device only, because a run on a locked iPhone must read it. `app.start` answers the open database
when the layout got there first.

shortcut: the database stays connected after the task. The system suspends or ends the process; closing it could
close a database the layout holds. Revisit if a battery measure shows the stream held open.

## 4. Copy

Two new keys, in both catalogues, without a plural so the app can format them before #1301:
`queued_reminderTitle` and `queued_reminderBody` (`{count}`). `push_channelUploadsSync` names the channel. The refusal
uses the existing `queued_refusedTitle` and `queued_subject*`.

## 5. The shortened delay

`EXPO_PUBLIC_REMINDER_SECONDS` at build time replaces the day, for the device check.

## 6. Subtract first

Nothing to remove: `start.ts`'s `drain` is reused by taking its limit as an argument, and no code this change touches is
dead.

## 7. Tests first

Each in Node, seen red by breaking the line it covers:

- `start.test.ts`: `background` sends a queued write and answers `0`; a write held for an update stays queued and
  `outdated` is told; leaving the foreground tells `remind` the count; an upload that empties the queue tells it `0`;
  a refused write reaches `refused` with the database.
- `refusal.test.ts`: active raises nothing; a root refusal raises one with the subject's line; a write refused under
  another raises nothing; a subject that is gone uses the title alone.
