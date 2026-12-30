# Design

## Context

See the proposal for the measurement. Reads stay synced streams and writes stay mutators; no schema change. The one
source for "offline" is `isOffline` (`sync/read/offline.ts`) over the sync's status. Today it knows only failed attempts.

With a VPN, Android reports a connected network in airplane mode (`type: VPN`, `isConnected: true`,
`isInternetReachable: false`). `isConnected` alone would miss it. On iOS the two are always equal.

## Decisions

**`isOffline` learns the system's word.** `sync/read/offline.ts` holds `network.reachable`, `true` until the system says
otherwise, and `isOffline` becomes `!connected && (downloadError != null || !network.reachable)`. A working connection
outranks the flag, so a network whose internet check is blocked does not read as offline. The failed attempt alone is
not enough: every connect starts with an empty status, and with a session past its hour the attempt first waits up to
about 25 s for the renewal's retries. The flag is set before the reconnect, whose status change renders the readers.

**Changes reconnect.** `createStart` gets `network: (listener: (state: string, reachable: boolean) => void) => void`,
registered once per start. `native.ts` wires `addNetworkStateListener`, plus one `getNetworkStateAsync()` because
Android's first report can be sent before JavaScript listens. The state is the three fields as one string. `start`
compares it with the last one, since Android reports every change of signal strength. The first state is only
remembered, unless it is unreachable. A return on Android can come as two states (not yet validated, then validated)
and then costs two reconnects.

**`modules/connections`, Android.** A local Expo module beside `backup` and `scroll-to-row`, the first with Android code.
At the application's start it sets React Native's `OkHttpClientFactory`: `createClientBuilder()` plus a `SocketFactory`
that remembers its open sockets weakly. Its one function closes them. OkHttp drops a connection whose socket is closed
and fails its requests, or sends them again itself on a new one, which is harmless for queued writes: they carry an id. `fetch`,
`expo/fetch` and with them PowerSync, the app API and the auth client all build on that factory. iOS needs nothing: its
client opened a new stream each time in the service's log.

The factory also serves clients that are not meant:

- `expo-image`: a photo that loads during a reconnect starts over. `MediaImage` tries again when `connected` changes.
- The cache: React Native has a builder with a 10 MB disk cache and one without, and the factory cannot tell who asks.
  The one without is used, or photos would be kept in a cache that a sign-out does not clear. `fetch` loses its cache,
  which it does not need: what the app shows is synced.
- Metro's Fast Refresh socket in a development build: on a phone over `adb reverse` it runs over the loopback address,
  which is never closed. Over the local network or on an emulator, Fast Refresh asks for a reload after a reconnect.

**`reconnect` closes first.** `start` gets `dropConnections: () => void` and calls it at the head of the existing
`reconnect`, so all its callers profit, the return from the background included. `disconnect()` waits for a running upload, up to
the send's 15 s; its request now fails at once instead. The write stays queued and is sent again, and the server ignores
one it has stored (`sync/mutations`). On iOS the system fails the request itself.

**A failed renewal is forgotten.** auth-js answers from `lastRefreshFailure` for 60 s after a failed renewal. The field
is protected and has no public reset, so `auth/client.ts` gets `forgetFailedRenewal(auth)`, which sets it to `null`. A
renewal that still runs would set it again, so it waits for that one first (`refreshingDeferred`) and starts none
itself. Tests against the real client fail if an update renames a field. Called at each reconnect, between the
disconnect and the connect. A renewal that is between two retries at that moment can still take up to 13 s.

**Unconfirmed upload.** `start` takes `lastSyncedAt` when an upload starts: it stands still while a write is queued.
After an upload it remembers the number of downloaded operations, and
looks again after 10 s:

- `lastSyncedAt` has moved: confirmed. An empty checkpoint moves it too, so a quiet stream is not taken for a dead one.
- Only the downloaded operations have moved: a long catch-up. Remember them and look again in 10 s.
- A write is queued: do nothing, its own upload gets a look.
- Neither has moved: connect anew if connected, and stop looking. The `downloading` flag cannot tell this, it stays on in a
  dead stream and behind a checkpoint held back by a queued write.

Each upload has its own look, so a later one never puts an unconfirmed one off. A reconnect or a stop makes the pending
looks void. The time may be stamped in whole seconds, so a confirmation in the second of the
previous sync can cost one needless reconnect.

**The save's wait.** `saveQueued` uses `isOffline` in place of its own copy of the rule and races `answerOf` against
`db.waitForStatus(isOffline, signal)`. `answerOf` in `packages/shared` stays as it is.

## Risks

- That the factory is in place before the first client is built is checked on the phone, not in a test.
- A network that flaps: PowerSync shares one disconnect and keeps the latest connect.
- #1832: a reconnect closes the stream it replaces. The final check compares the number of open streams in the service's
  log before and after.
