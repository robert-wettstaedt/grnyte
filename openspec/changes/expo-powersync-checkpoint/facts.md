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
