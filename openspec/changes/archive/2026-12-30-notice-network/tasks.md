# Tasks

Each test is written first and seen red.

## 1. The dead connections (Android)

- [x] 1.1 `expo-network` in `apps/native/package.json` and the lock file
- [x] 1.2 `modules/connections`: the factory with the remembering `SocketFactory`, set at the application's start, and the
      function that closes the sockets, loopback ones left out
- [x] 1.3 On the phone, before anything builds on it: closing the sockets on a network change gives times like the trial's

## 2. Follow the network

- [x] 2.1 `offline.test.ts`, then `offline.ts`: not connected and no internet is offline; connected outranks it
- [x] 2.2 `start.test.ts`, then `start.ts`: a changed state opens a new stream and drops the connections first; the same
      state does not; the first one only when unreachable; nothing after `stop`
- [x] 2.3 A test against the real auth client, then `forgetFailedRenewal`: after a failed renewal the next read of the
      session tries again
- [x] 2.4 `native.ts`: wires `expo-network`, the flag, the module and the renewal

## 3. Unconfirmed uploads

- [x] 3.1 `start.test.ts`, then `start.ts`: no checkpoint after an upload opens one new stream after the wait; a
      checkpoint, also one without changes, opens none, nor does a download that goes on or a stopped account
- [x] 3.2 The same for the harder cases: a download that stalls and a checkpoint held back by a queued write open one; an
      upload right after a confirmed one is watched for its own full wait

## 4. The save's wait

- [x] 4.1 `saveQueued.test.ts`, then `saveQueued.ts`: going offline while waiting ends the wait with `waiting: true`; an
      answer still wins; the tests' stand-in sets `currentStatus`, which is what the code reads

## 5. Checks

- [x] 5.1 `apps/native/AGENTS.md`: what `native.ts` touches, why the connections are closed, and the line on Android's
      HTTP cache
- [x] 5.2 prettier, eslint, vitest, `check`, `lint:unused`, `lint:duplication`, `lint:health` over the touched paths
- [x] 5.3 Android phone over HTTPS: airplane mode on and off at least 5 times with an ascent saved offline; times for the
      save and the mark; the service's log shows one new stream per distinct state and none left open
- [x] 5.4 Android phone over HTTPS: airplane mode while a form waits for the answer and its upload is on the way; the wait
      ends, and the time of the resend after the return
- [x] 5.5 Android phone: the same as 5.3 once with an expired session
- [x] 5.6 Android phone: a page with photos across a reconnect shows them all, and Fast Refresh still works after one
- [x] 5.7 iPhone simulator, server unreachable (its network state cannot change): offline save and return still work
- [x] 5.8 Release builds on Android and iPhone start and save offline; on Android 5.3 once more against the same HTTPS
      addresses
