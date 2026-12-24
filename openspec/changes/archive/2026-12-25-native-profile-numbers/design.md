# Design

## Context

On the web, `ProfileView.svelte` gets the numbers from `deriveStats` over the person's ascents. An ascent whose route
is not on the device is dropped before that (`userAscentDetailList` in
`apps/web/src/lib/entities/logbook/ascent/model/resources.svelte.ts`): a deleted route no longer syncs, while its
ascents still do. The contributions come from the server.

## What exists and is used

| Need                         | Used                                                                                                           |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- |
| The person's sent routes     | `SENT_ROUTES_SQL` (`apps/native/src/map/explore/match/matches.ts`): distinct, no attempts, routes inner joined |
| Known, on its way or offline | The rule of `answerOf` (`apps/native/src/markdown/names/references.ts`), see decision 2                        |
| Reading again after a sync   | The answer as a query parameter, as `NAMES_SQL` in the same file                                               |
| The contributions            | The route `users/contribution-count`, with the app's `api` and the session, as `createPush` has them           |

## Decisions

1. **Sends and the hardest grade are `count(*)` and `max(gradeFk)` over `SENT_ROUTES_SQL`.** A route without a grade
   counts as a send, a route that is not on the device does not, both as on the web. Grade ids run from easy to hard,
   which the web relies on as well. Alternative: move `deriveStats` to the shared library. It needs every ascent row
   in JavaScript to answer two numbers.
2. **A number is `known`, `arriving` or `unavailable`.** It is known once the streams `region_activity` (ascents) and
   `guidebook` (routes) have both synced, now or on an earlier start. Before that it is arriving while the device is
   connected or no download has failed yet, and else unavailable. `connecting` is not asked: offline, every retry may
   set it again, and the page would flicker. `answerOf` differs in one point, on purpose: online it waits for a sync
   since the start, which would hide numbers the device already has.
3. **The state is a parameter of the query.** At the moment a stream reports synced, a watched query still holds its
   older rows, which would show a false 0. A changed parameter reads again, and until that read ends
   (`isLoading`, or `fetchReason` `settings-changed`) the numbers count as arriving.
4. **Contributions are asked for when the screen comes into focus and when the connection returns.** The last number
   stays while the next answer is on its way and when that fails. Without one, a failure is unavailable. It is held in
   the hook's state, which goes with the account (`SignedIn` is keyed by it), never in a module: the next account
   would see it. Alternative: keep it on the device. That needs a store that sign-out clears, for a number nobody
   waits for.
5. **The debug screen shows the numbers in one line**, without a name or an id, since that text can be shared. The
   page's change removes the line.

`users`, `ascents` and `routes` are synced streams. The contributions are a server read. No writes, no schema change.

## Risks

- The hook itself has no test, because the package has no component test runner. Mitigation: its rules are plain
  functions with Node tests, and its asking is driven on a simulator (tasks 1.6 and 1.7).
