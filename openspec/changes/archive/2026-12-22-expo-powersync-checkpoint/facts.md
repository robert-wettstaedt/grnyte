# Facts

What the runs of this change showed. No account names, no region names.

## Local stack, Android phone (2026-12-22)

App 0.1.0, Android 14 (API 34), a development build with the bundle built in, WebSocket unless stated. These are
not the early run: the server is the local stack on the same network.

| What                            | Result                                                              |
| ------------------------------- | ------------------------------------------------------------------- |
| First sync, fresh install       | 8.4 s for 1,216 areas, 1,788 blocks, 8,108 routes and 1,557 ascents |
| First sync, by stream priority  | 1.1 s, 3.4 s, 7.1 s, 8.4 s (priority 0 to 3)                        |
| First sync over HTTP, one run   | 8.7 s                                                               |
| Cold start to the first map row | 1.2 s, then 0.94 s and 0.96 s; the collection row 40 ms later       |

Held write (task 6.5, without the `required` leg): the servers were made unreachable from the phone instead of
airplane mode, because the phone is driven over Wi-Fi. One ascent logged while cut off stayed queued over a kill
and relaunch. On reconnect the route's ascent rows on the server went from 1 to 2, once. The delete from the debug
screen took them back to 1.

Sign-out with one queued write: the question appeared after the drain, "Sign out anyway" left the database folder
empty, and the server row count did not change.

## Mutation run, `apps/native` (2026-12-22)

320 mutants killed, 43 survived, 68 without coverage. The uncovered ones are the device edges no Node test loads
(`sync/native.ts`, `sync/collections.ts`, `temp/debug/stored.ts`, `polyfills.ts`).

Two survivors were gaps and got tests: the session store's `removeItem` could be emptied unseen, and the
sign-out could lose `scope: 'local'`, which would sign every device out. A value the store did not write has a
test now too.

The rest, by kind:

- Timer clean-up after a request (`clearTimeout` in `authFetch.ts` and `send.ts`): no behaviour to observe.
- A `catch` that returns `undefined` replaced by an empty block: the same value.
- Storage names replaced by other strings (`session.ts`): every reader and writer uses the same constant.
- Optional chaining on a value the tests never leave unset on that path (`start.ts`, `guard.ts`, `authFetch.ts`).
- The drain loop's `<` against `<=`: one more 100 ms wait.
- Boundaries of the 5 s away rule (`>` against `>=`, a return with no leave recorded): the tests use 1 s and 10 s.
- A second `start` for the open account opening it again: not tested, the layout starts once per account.
- Debug rules: the soak's return limit at exactly its bound, and two guards the hooks never reach unset.

## Mutation run, the three moved rules in `packages/shared` (2026-12-22)

88 killed and 18 survived at first. Tests added for the version comparison (numbers of two digits, a leading or
trailing stray character) and for the session check's sign-out staying on this device. After them:

- `version.ts`: 2 left. `<` against `<=` behind a `!==` guard is the same answer, and the `?? ''` filler only
  has to fail the pattern.
- `checkSession.ts`: 2 left. The same filler for a missing error code, and a thrown renewal error replaced by
  an empty object: either way it is no definitive refusal, unless the thrown error carried a refusal code, which
  no test throws.
- `collections.ts`: 8 left, all on the wrapper that gives a query with no filter one that matches every row.
  The tests load collections without a filter only, so the branch for a query that has one is not exercised.

## Clean install, timed (2026-12-22)

`npm ci` with `PUPPETEER_SKIP_DOWNLOAD=1` from an exported tree with no `node_modules`, package cache warm:
`develop` 16 s for 1,700 packages, this branch 24 s for 2,245. Eight seconds more, so the web project's install
stays as it is. A cold cache was not timed. In the branch's tree `npm ls react react-native` lists `react`
19.3.0 and `react-native` 0.88.2 only.

## Early run, Android phone on production (2026-12-22)

Release build 0.1.0, Android 14 (API 34), over Wi-Fi. Rows synced: 1,345 areas, 2,826 blocks, 10,340 routes,
1,157 ascents.

| Number                        | WebSocket          | HTTP               | Bar    |
| ----------------------------- | ------------------ | ------------------ | ------ |
| First sync, 3 fresh sign-ins  | 10.1, 9.9, 10.0 s  | 5.6, 5.4, 5.1 s    | 15 s   |
| First sync, median            | 10.0 s             | 5.4 s              | passes |
| Median to priority 0 / 1 / 2  | 0.76 / 3.0 / 8.1 s | 0.48 / 1.2 / 3.6 s |        |
| Cold start to the map, median | 0.58 s of 10       | not measured       | passes |
| Cold start to a collection    | 0.61 s of 10       | not measured       |        |

The debug switch holds the transport in memory, so a killed app starts on the default again: all ten cold
starts ran on WebSocket. Cold start on HTTP is measured once the constant is set.

Offline ascent on the Android phone: logged in airplane mode, the app closed, reopened with a connection. The
queue went to 0 and the screen's delete ran, after which the screen held no test ascent and nothing queued. Read
from the device only: the server's row count was not checked on production.

## Early run, iPhone on production (2026-12-22)

Release build 0.1.0, iPhone SE (2nd generation), iOS 27.2.1, over Wi-Fi. The same rows synced as on Android.

| Number                        | WebSocket          | HTTP                | Bar    |
| ----------------------------- | ------------------ | ------------------- | ------ |
| First sync, 3 fresh sign-ins  | 6.8, 7.4, 6.7 s    | 2.4, 2.6, 2.5 s     | 15 s   |
| First sync, median            | 6.8 s              | 2.5 s               | passes |
| Median to priority 0 / 1 / 2  | 0.49 / 1.4 / 4.5 s | 0.36 / 0.63 / 1.9 s |        |
| Cold start to the map, median | 0.28 s of 6        | not measured        | passes |
| Cold start to a collection    | 0.29 s of 6        | not measured        |        |

The screen's own HTTP median is 2.6 s of 4 runs, one more than the three listed.

## Transport (2026-12-22)

HTTP has the lower median first sync on both devices, by 46% on Android and 63% on iOS, so the 10% rule does
not come into play. `TRANSPORT` in `apps/native/src/sync/start.ts` is HTTP. The PWA uses WebSocket because of a
fetch stall in WebKit; that the native apps do not show it is read from these six HTTP runs, no more.

## Cold start on HTTP and the iPhone's offline ascent (2026-12-22)

Five launches from a killed app on the build with HTTP as the default.

| Device        | To the map, median | To a collection, median |
| ------------- | ------------------ | ----------------------- |
| iPhone        | 0.29 s             | 0.30 s                  |
| Android phone | 0.59 s             | 0.62 s                  |

No sync stalled or dropped on either transport during the runs, as the person driving saw them.

Offline ascent on the iPhone: logged in airplane mode, the app closed, reopened with a connection, then deleted
from the screen, which afterwards held no test ascent and nothing queued. As on Android, read from the device
only.

## Soak on production (2026-12-22)

One hour on HTTP on each device, the app on screen with the display kept awake, sent to the background and back
five times.

| Device        | Process restarts | Returns | Longest return to a newer sync | Reconnects | Samples | Verdict |
| ------------- | ---------------- | ------- | ------------------------------ | ---------- | ------- | ------- |
| iPhone        | 0                | 5       | 9.7 s                          | 5          | 350     | pass    |
| Android phone | 0                | 5       | 10.0 s                         | 3          | 350     | pass    |

Whether one of the returns followed more than ten minutes away is the driver's word; the summary does not hold
the length of each absence.

On the iOS Simulator against the local stack, on WebSocket and left on screen: 0 restarts, 12 reconnects over 379
samples, no return.

## Result of the early run (2026-12-22)

| Bar                                            | iPhone                 | Android phone          | Verdict                                         |
| ---------------------------------------------- | ---------------------- | ---------------------- | ----------------------------------------------- |
| Cold start to the first map read under 2 s     | 0.29 s                 | 0.59 s                 | passes, by the mark and by the recordings below |
| First sync of the biggest region under 15 s    | 2.5 s (HTTP)           | 5.4 s (HTTP)           | passes                                          |
| An ascent logged offline reaches the server    | queue emptied, deleted | queue emptied, deleted | passes, as seen on the device                   |
| One-hour soak with no reload, returns included | 0 restarts, 5 returns  | 0 restarts, 5 returns  | passes                                          |

No bar was missed. What the early run does not measure:

- Drawing the markers: cold start ends at the map query's first result, not at a marker on screen.
- The real ascent form: the test ascent goes through the shared queue entry from a button.
- The server's side of the offline ascent: that it arrived exactly once was not read on production.
- The service's log line for the chosen transport (task 7.4), which needs access to the production service.
- The iPhone build ran under a temporary app ID (see #1398), which none of the measured paths checks.

## Held write, offline sign-out and the cold start recording, Android phone on the local stack (2026-12-22)

Debug build with the bundle built in, servers cut off by removing the port mappings.

- Held write: an ascent logged with no connection stayed queued. With `required` raised and the connection back,
  the blocking notice showed and the server's count for the route stayed at 1. The notice's sign-out asked "Sign
  out before uploading? Not uploaded yet: 1"; Cancel returned to the notice. With `required` cleared and the app
  reopened, the count went to 2 once, and the screen's delete took it back to 1.
- Sign-out with no connection and nothing queued: the sign-in screen showed and the database folder went from
  three files to none.
- Cold start against a screen recording, one launch: **the two do not agree.** The app's mark read 1.12 s. In
  the recording the launch animation starts at 1.96 s, the debug screen first paints at 3.79 s and the cold start
  line is on screen at 4.21 s, which is 2.25 s after the launch began: 1.1 s more than the mark, against an
  allowed 0.2 s. The cause, read in React Native's source: no code on Android logs the app's startup start, so
  `rnStartupTiming.startTime` falls back to the start of the React runtime, after the process and the native
  app have started. The mark leaves that stretch out. How long it is on a Release build is not measured: this
  was a debug build while recording, both of which slow a launch. Until a Release build is recorded, read every
  cold start number above as "from the runtime's start", not as what the eye sees. iOS logs its own startup
  start, not checked against a recording either.

## Cold start against a screen recording, iPhone, production Release build (2026-12-22)

One launch at 60 frames a second. The icon darkens under the finger at 1.82 s, the launch animation starts at
2.03 s, and the "cold start, map" line is on screen at 2.42 s, reading 322 ms. From the start of the launch
that is 0.39 s, within 0.07 s of the mark; from the finger touching the icon it is 0.60 s. The mark holds on
iOS, and the bar passes there by eye.

## Cold start against a screen recording, Android phone, production Release build (2026-12-22)

One launch. The picture first changes at 2.06 s and the "cold start, map" line is on screen at 2.75 s, reading
579 ms: 0.68 s by eye, 0.10 s more than the mark. The native start-up the mark leaves out is that 0.1 s on a
Release build; the 1.1 s seen earlier was the debug build. The mark holds on both devices within 0.2 s, and the
cold start bar passes by eye on both.

## The transport in the service log, local stack (2026-12-22)

The local sync service logs a device connection by its transport: the Android phone on the HTTP build shows
as `POST /sync/stream` with a request id starting `h/`, the iOS Simulator on the earlier WebSocket build as
`STREAM /sync/stream` with one starting `s/`. Each line carries the app's user agent
(`powersync-react-native ... android/34`). The production service's log for the day of the run shows the same: `POST /sync/stream` and
`STREAM /sync/stream` lines for both `android/34` and `ios/27.2.1`, as both transports were measured.
