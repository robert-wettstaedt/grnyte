# Proposal

## Why

The native feed ends at the horizon of the events a device holds, so it stops earlier than the web's feed for the
same account (#1616, part of #1316, follows #1577). The web asks its server for what lies below. The native app has
the route for that, `POST /api/app/v1/read`, and no caller yet.

## In scope

- Below the horizon the native feed reads older entries from the app server, a page at a time, and shows them under
  the device's entries.
- Without a connection the list ends at the horizon, says why and offers to try again.
- A reaction on an entry that came from the server shows at once and stays right.

## Non-goals

- Comments, the page of a single entry and the feed filters (#1993). The read is shaped so that a filter reaches the
  device's statement and the server's question through one object, and no filter is built.
- Keeping the server's entries on the device: they live as long as the feed page does.
- The look of the cards (#1919). No file under `feed/card`, `feed/entry`, `feed/rows` or `feed/reaction` changes.
- Any change to the server's answer, the route or the contract of `/api/app/v1/read`.

## What Changes

- `apps/native/src/feed/data`: `useFeed` gets the entries below the horizon from a new read of the server's
  `listEvents` query, and joins them to the device's entries before they are grouped.
- `apps/native/src/feed/page`: the end of the list has two more states, reading and no connection.
- `packages/shared/src/powersync`: the card tree maps a row of the server back to a stored card, the reverse of
  `cardRow`, so that the native `toEvent` reads both.
- `apps/native/src/sync/native.ts`: the one place that joins the API caller and the session to the new read.
- `apps/web/src/lib/entities/feed/event/model/queries.ts`: a comment that native builds call `listEvents` from 0.1.0
  on. From then on the query's name and arguments only widen (`AGENTS.md`, "Deploys are not atomic").

Nothing here is client-breaking: no URL, remote function export, mutator or `manifest.id` changes, and open tabs of
the web are not touched.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sync/local-feed`: new requirements for the native app past its held window: the server's older entries, when
  they are read again, the end without a connection, and reactions on entries the device does not hold. The two
  requirements on the same for the PWA now name the PWA.
- `sync/server-reads`: the requirement that a server read is fetched again when it may be stale, change markers
  included, now names the PWA. The native feed's own rule is in `sync/local-feed`.

## Impact

- Entity modules: the feed event's read rules in `packages/shared` are reused as they are; `powersync/cardTree.ts`
  and `powersync/rows.ts` gain the reverse mapping.
- Route: `POST /api/app/v1/read` with the query `listEvents` gets its first native caller. Tables: none change.
- No new dependency and no new message: `feed_loadOlder`, `feed_olderNeedConnection`, `common_retry` and
  `error_generic_title` exist in both catalogues. `feed_mostRecentOnly` loses its only reader and leaves both.
