# Notice at once when the network goes or comes back

## Why

In the native app a save made offline spins for 10 seconds before it says that it was saved on the device, and an
ascent saved offline keeps its "Not uploaded yet" mark for up to 18 seconds after the network is back.

Measured on an Android phone in airplane mode, development build:

| HTTPS through a VPN, valid session  | Today             | New connection on each change | Same, and no reuse of old connections |
| ----------------------------------- | ----------------- | ----------------------------- | ------------------------------------- |
| Save while offline                  | 10.1 s (all of 3) | 10.0 to 10.1 s (all of 4)     | 0.03, 0.07, 0.03 s                    |
| Mark gone after the network is back | 3, 10, 18 s       | 5, 9, 9, 9 s                  | 0.7, 0.7, 0.9 s                       |

Two causes:

- Nothing tells the sync that the network went. `connected` stayed true for the whole time offline, so `saveQueued`
  waits for an answer that cannot come, and every offline reader shows the online state.
- Android's HTTP client keeps the dead connection in its pool. A new stream and the upload are put on it and wait until
  the system's retransmission gets through, which takes longer the longer the phone was offline. Connecting anew alone
  therefore does not help enough.

## What Changes

- The app listens to the system's network state (`expo-network`, new) and connects the sync anew on every change.
- `isOffline` also says offline while the system reports no internet and the sync is not connected. Every reader of it
  follows without a change of its own.
- Whenever the Android app connects the sync anew, it first closes the open connections of React Native's HTTP client
  (a small local module, `modules/connections`), so no request waits on a dead one. Today's reconnect after a return
  from the background gets this too.
- A renewal of the session that failed while offline is forgotten when the network changes. The auth client otherwise
  refuses to try again for 60 seconds, which after an hour offline would keep the mark for that long.
- An upload that the sync has not confirmed within 10 seconds makes the sync connect anew, once per upload.
- A save stops waiting for the server's answer as soon as the sync is offline.

No copy, URL, route, table, mutator or synced shape changes. The new native dependency needs a new build.

### State changes a person sees

| Change                                                                  | Motion                                     |
| ----------------------------------------------------------------------- | ------------------------------------------ |
| The save button's spinner ends sooner, offline or when the network goes | None new: the form closes as it does today |
| The "Not uploaded yet" mark on a row goes sooner                        | None new: the row's own change of today    |
| Offline texts and disabled photo fields follow the network at once      | None new: they swap as today               |

## Options checked

- PowerSync has no network awareness. Its own retry asks for the same checkpoint again after 10 seconds.
- `@react-native-community/netinfo`: not installed; its reachability check asks an outside server on a timer.
  `expo-network` reads the same system callbacks and belongs to the SDK in use.
- `connection: close` on every request, the trial in the table: needs no native code, but an HTTP/2 request cut before its
  answer leaves its connection in the pool, so a save cut by the loss would wait again. It also costs a TLS handshake
  per request.
- A ping on the connection (`pingInterval`): notices only after its interval, and wakes the radio.
- OkHttp's own `evictAll()`: leaves connections alone that still carry a request, which are the ones in question.

Effort medium, no deviation from the platform guidelines or Expo.

## Non-goals

- A shorter wait while online.
- Telling a network without internet from a working one before a request fails: a save there still waits 10 seconds.
- Streams left open after a checksum mismatch (#1832).
- Videos and map tiles, which have HTTP clients of their own. A photo that loads during a reconnect starts over.
- The PWA.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/native-client`: the sync follows the system's network state, and connects anew when an upload is not confirmed.
- `sync/offline-writes`: a form that waits for the server stops waiting when the network goes.

## Impact

`apps/native`: `src/sync/start.ts`, `src/sync/native.ts`, `src/sync/read/offline.ts`, `src/forms/actions/saveQueued.ts`,
`src/auth/client.ts` and their tests, the new `modules/connections` (Android only), `AGENTS.md`, `expo-network` in
`package.json`. About 15 files.
