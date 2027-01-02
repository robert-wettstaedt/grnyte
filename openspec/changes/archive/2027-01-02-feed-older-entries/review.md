# Plan review: feed-older-entries

Status: clean (2027-01-01, round 3)

## Rounds

- Round 1: snapshot `87d43699c0c62f9fef22f96db5bd33b61a5283f1`, reader and grounding.
- Round 2: snapshot `26644b8dd7b577845255a89986853f0a8149906f`, reader and grounding.
- Round 3: snapshot `42fcaea10f4f66315a7fc61e07f89932535273ab`, reader and grounding: clean, every `fixed` row
  confirmed, nine apply notes. The reader's paraphrases matched the plan: two independent questions, **More** and
  **Again**, the rows below dropped when the lists no longer meet, and the reader's emoji passed per event.

### Round 1, reader's paraphrases

**What this proposes.** Below the last entry a device holds, the native feed asks the app server for older ones with
the existing `listEvents` query, through `POST /api/app/v1/read`. The question starts at the device's last entry and
its limit grows by 50 each time the reader presses "Load older". Each server row is mapped back to the device's stored
card form, so that one list goes through the existing `toEvent`, grouping and wishes. The end of the list gets a busy
button while it reads, a line with "Retry" without a connection, and the existing failure line. A reaction on a server
entry goes through the same queue, and its overlay stays until the server has answered the write and the older entries
were read again.

**How the existing system works, per this plan.** The device holds a window of recent events per region, and `useFeed`
reads it live with `EVENT_WINDOW_SQL` down to a horizon; `pageOf` reports `cut` when older events may exist only on the
server. Cards are JSON strings with stored column names. The server's `listEvents` has the same order and hides the
same import rows, but answers in Zero's camelCase shape, and `cardRow` already maps stored to Zero. Reactions are
queued writes, and `useWishes` draws a tap until the device's read has read it back. `createContributions` is the
existing pattern for a native call to the server with the session's token.

Both match the intent of the issue.

### Round 2, reader's paraphrases

**What this proposes.** When the native feed reaches the end of the events the device holds and the reader presses
"Load older", the app asks the app server for the next 50 older events with the existing `listEvents` query, and shows
them below the device's own. The hook keeps every row it has shown. It reads the part below again when the device's
end moves, when the app comes back to the front, when it is online again after a failed read, and after the reader's
own reaction was answered. Server rows are mapped back to the device's stored card form, so one list goes through the
existing parsing, grouping and reaction overlay. The end of the list gets a busy button and a "needs a connection" line
with "Retry". A reaction on an entry the device does not hold is still a queued write, but the caller passes the emoji
to take back, and the overlay stays until the server answered the write and the entries were read again.

**How the existing system works, per this plan.** The device syncs a window of recent events per region and category,
and `useFeed` reads it live with `EVENT_WINDOW_SQL` down to a horizon that can move with every sync. `pageOf` reports
`cut` when older events may exist only on the server. The server's `listEvents` has the same order and hides the same
import rows, but answers in Zero's camelCase shape; `cardRow` maps stored to Zero, and nothing maps back yet. Reactions
go through the device's queue, and `useWishes` draws a tap until the device's read has read it back.
`createContributions` is the pattern for a native server call with the session's token, and `isOffline` is the app's
word for offline.

Both match the intent.

Subtract and test first (2027-01-01): the `recentOnly` end, its text and the key `feed_mostRecentOnly` go before
the new end states are added (task 4.1, 4.2). Nothing else in the touched modules is removable. Every task group
names the test it writes first and sees red.

## Claims

Round 1, grounding: every claim about existing code held, except the two below (P1, P3). Checked and held: the
device's statement and `listEvents` share order and the bulk-import rule, `upTo` is inclusive on the (time, id) pair,
`POST /api/app/v1/read` runs `listEvents` for a bearer session and answers in `data.data`, the server's statement
timeout is 10 s, the reverse mapping is lossless for what the native `toEvent` reads, `answerOf` of the queue answers
`applied`, `refused` or nothing within its time, `feed/data` holds seven modules and `feed/page` six, `ActionButton`
has `busy`, the API answers `error_offline_title` after 15 s, and the native build is 0.1.0.

| Claim                                                               | Result                            |
| ------------------------------------------------------------------- | --------------------------------- |
| "The save is unchanged" works for an entry the device does not hold | contradicted for taking back (P1) |
| `feed_mostRecentOnly` is the PWA's line                             | contradicted (P3)                 |
| The device's end moves only when the reader takes new events in     | contradicted (P2)                 |

Round 2, grounding: the claims in the diff held (`isOffline` takes the status `useFeed` has, `answerOf` can wait an
hour, `feed_mostRecentOnly` has no other reader, the MODIFIED blocks are whole, the markers have no reader in the
app), except that one emoji serves every event of a joined row (P15).

## Findings

| id  | raised by         | file:line                        | severity   | claim                                                                                                                              | status     | reason                                                                                                                                              |
| --- | ----------------- | -------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | grounding, reader | design.md Decision 5             | blocker    | Taking an emoji back on a server entry queues nothing: `takeBack` reads the held emoji from the device, which holds none.          | fixed      | Decision 5: the caller passes the emoji the entry shows. Tasks 3.1, 5.2.                                                                            |
| P2  | reader, grounding | design.md Decision 2             | blocker    | The horizon moves at every sync, and the list can end at its page limit again: rows fall into a gap, or "Load older" does nothing. | fixed      | Decisions 1 and 2: what was shown below the device's end stays, the server decides the end once it is asked. Task 2.2.                              |
| P3  | grounding, reader | design.md Differences            | blocker    | The PWA has no "Only the most recent entries" line; the key loses its only reader.                                                 | fixed      | Corrected; the key leaves both catalogues (task 4.2, `x-paths`).                                                                                    |
| P4  | reader            | tasks.md 2.3                     | major      | Offline with a session that could not be renewed answers "Something went wrong".                                                   | fixed      | A failure counts as no connection while `isOffline` says so (Decision 4, spec scenario).                                                            |
| P5  | reader            | spec delta                       | major      | The main spec's two requirements for "a PowerSync build" contradict the delta.                                                     | fixed      | MODIFIED: both name the PWA.                                                                                                                        |
| P6  | grounding, reader | spec delta, design.md Decision 5 | major      | A reaction refused after the wait keeps showing, against the spec.                                                                 | fixed      | The wait is an hour, and the spec says so. Task 3.2 tests a refused outcome.                                                                        |
| P7  | reader            | design.md Decisions 1, 2, 5      | major      | `sync/server-reads` asks that a server read on screen is read again; the plan did not.                                             | fixed      | New requirement and Decision 2: own reaction, return to the front, back online, the end moved. Markers are not followed: a difference for the user. |
| P8  | reader            | design.md Decision 6             | major      | The list is no longer bounded and stays a `FlatList`, against "Long lists" in `apps/native/AGENTS.md`.                             | fixed      | Named under Risks with its reason; task 5.6 measures and opens the issue.                                                                           |
| P9  | reader            | design.md Differences            | apply-note | Use `isOffline` for the end of the list.                                                                                           | fixed      | Decision 6 and the spec: the line shows while offline, "Load older" returns by itself.                                                              |
| P10 | reader            | design.md Decision 1             | apply-note | A slow large answer counts as offline.                                                                                             | fixed      | "Load older" asks one page; only asking again reads all below.                                                                                      |
| P11 | grounding, reader | .openspec.yaml                   | apply-note | `findings.md` was named through a symlink.                                                                                         | fixed      | The `.agents/` path.                                                                                                                                |
| P12 | grounding         | tasks.md 1.1                     | apply-note | A raw card does not equal its round trip.                                                                                          | apply-note | Under task 1.1.                                                                                                                                     |
| P13 | grounding         | design.md Differences            | apply-note | "Nothing to see" is not quite right.                                                                                               | fixed      | The difference names deleted places and people who left.                                                                                            |
| P14 | reader            | design.md Decision 5             | nit        | Two functions are called `answerOf`.                                                                                               | fixed      | The module is named.                                                                                                                                |
| P15 | grounding, reader | design.md Decision 5             | major      | One passed emoji is not enough for a row that joins events: the reader can hold a different one on each.                           | fixed      | The emoji is passed per event, from the event's own reactions. Task 3.1, spec scenario.                                                             |
| P16 | grounding, reader | design.md Decisions 1, 2         | major      | **Again** can drop shown entries or leave a gap when unseen events lie between the new list and the old one.                       | fixed      | The rows below are dropped when the lists no longer join up, and **Again** replaces only down to its own last row. Task 2.2, spec scenario.         |
| P17 | grounding, reader | spec delta                       | major      | `sync/server-reads` still demands the change markers of every client (P7 reopened).                                                | fixed      | MODIFIED: that requirement names the PWA.                                                                                                           |
| P18 | reader            | design.md Decision 1             | major      | A page in flight was dropped when the end moved or the app returned.                                                               | fixed      | The two questions are independent. Task 2.2, spec scenario.                                                                                         |
| P19 | reader            | design.md Decision 1             | apply-note | After the whole history, an **Again** of exactly the shown rows offers "Load older" again.                                         | fixed      | **Again** asks two more than held. Task 2.2.                                                                                                        |
| P20 | reader            | design.md Decision 6             | apply-note | What a failed **Again** shows and what "Retry" repeats were open.                                                                  | fixed      | Decision 2: a failed **Again** is silent, "Retry" repeats **More**.                                                                                 |
| P21 | grounding         | design.md Decision 6             | apply-note | The line may not go by itself on a half-open connection.                                                                           | fixed      | Decision 6 limits the sentence to `isOffline`.                                                                                                      |
| P22 | grounding         | tasks.md 5.2                     | apply-note | A failed repeated read is not driven.                                                                                              | fixed      | Added to 5.2.                                                                                                                                       |
| P23 | grounding, reader | design.md Decision 1             | apply-note | An unfilled **Again** must replace all held rows.                                                                                  | apply-note | Under task 2.2.                                                                                                                                     |
| P24 | reader            | design.md Decision 2             | apply-note | A continued event shows twice until **Again** answers.                                                                             | apply-note | Under task 2.2.                                                                                                                                     |
| P25 | grounding, reader | design.md Decision 2             | apply-note | Keeping rows and **Again** start with the first **More**; never with nothing held.                                                 | apply-note | Under task 2.2.                                                                                                                                     |
| P26 | grounding, reader | design.md Decisions 1, 2         | apply-note | After the rows are dropped, the device's limit must grow again.                                                                    | apply-note | Under task 2.2.                                                                                                                                     |
| P27 | reader            | design.md Decision 5             | apply-note | A joined row across the device's end: wait when any of its events is not held.                                                     | apply-note | Under task 3.2.                                                                                                                                     |
| P28 | reader            | design.md Decision 5             | apply-note | A wish on a row that was dropped never ends.                                                                                       | apply-note | Under task 3.2.                                                                                                                                     |
