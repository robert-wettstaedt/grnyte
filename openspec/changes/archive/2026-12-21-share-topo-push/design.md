# Design

## Context

See `proposal.md` for why. Web paths are relative to `apps/web/src/lib/entities/` unless they start with `apps/`
or `packages/`. The facts that shape the approach:

- `@grnyte/shared` is raw TypeScript without a build step. Its `AGENTS.md` forbids `$lib`, Svelte and Paraglide,
  allows one web global (`URL`), and has consumers import `@grnyte/shared/<domain>/<module>`.
- `guidebook/topo/lines/path.ts` is pure and imports one type, `TopoPoint` from `../model/dto`. It writes paths
  (`serializePoints`), but the function that reads them, `convertPathToPoints`, is in `../model/mapper.ts`, next
  to code that needs Zero's types. The path tests use both.
- `convertPathToPoints` gives each point an id with `crypto.randomUUID?.() ?? String(Math.random())`, inside a
  `try` that returns no points on any error. React Native has no `crypto`, so there every topo would come out
  empty, with no error.
- The topo editor finds points by id across all lines of a photo, and takes a stored line's points as
  `convertPathToPoints` made them. So an id must be unique across lines, not just within one.
- Most pushes are directed (about one notification row, sent to the person it concerns) or the digest (one summary
  of new activity in a person's regions). Admin alerts and the test push have no notification row; an alert has a tag of
  its own, and the test push uses the digest's. A queue-only notification type is pushed but never shown in the inbox.
- `feed/notification/push/push.ts` holds two things: the message (`PushPayload`, `isPushPayload`, `DIGEST_TAG`,
  `directedTag`) and the timing (debounce, digest quiet time, scan limits, the member-removal Undo). The timing
  is used by the cron and one web page. `notifications.server.test.ts` mocks the module to lower two limits.
- `feed/notification/row/sourceType.ts` is pure. It takes `NotificationSourceType` from the web's generated Zero
  schema, and its `satisfies Record<NotificationSourceType, Traits>` makes a type added to the database enum a
  compile error until it is described.
- `apps/web/src/lib/infra/db/schema/schema.ts` imports `OUTLIVES_MEMBERSHIP` from it for a row-level security
  policy. drizzle-kit and `tsx` load that file outside Vite. Both were tried with a table file that imports
  `@grnyte/shared`, and both load it.
- `pathnameFor` (`feed/notification/inbox/dispatch.ts`) is pure; its neighbours use Paraglide and entity code.
- `apps/web/src/sw.ts` checks every push with `isPushPayload` and is built by its own Vite build.

No synced stream, server read, mutator or remote function changes, and there is no schema change or backfill.

## Goals / Non-Goals

**Goals:**

- One implementation of each rule, tested in the library, used by the web app from day one.
- Git follows the moved files: a move changes only what the new place forces.

**Non-Goals:**

- Changing how the senders build or send a push.

## Decisions

### 1. Layout in the package

```
packages/shared/src/
  topo/path.ts          from topo/lines/path.ts, plus convertPathToPoints and TopoPoint
  push/payload.ts       the message half of push/push.ts
  push/sourceType.ts    from row/sourceType.ts
  push/pathname.ts      pathnameFor, from inbox/dispatch.ts
  push/channel.ts       new
```

`package.json` gains `./topo/*` and `./push/*` in `exports` and the matching `#` entries in `imports`. Tests move
with their code. Web files import the shared modules directly; no web file re-exports one.

### 2. The path parser joins the path model

`convertPathToPoints` and `TopoPoint` move into `topo/path.ts`. A viewer needs the parser before it can use
anything else in the file, and the round-trip tests need both halves.

The id becomes `String(Math.random())`, which is already the fallback today. It is unique enough for the handful
of points on a photo and needs no global.

Alternatives rejected: the point's index, because two lines would then share ids and the editor would move the
wrong point; `randomId`, because it needs `crypto` too; leaving the parser in the web app, because the native
viewer would then write its own.

### 3. The payload moves, the timing stays

`push/payload.ts` takes `PushPayload`, `isPushPayload`, `DIGEST_TAG` and `directedTag`. The web's `push/push.ts`
keeps the timing and its name, so the test that mocks it stays as it is.

Alternative rejected: moving the whole file. The native app sends nothing and runs no cron, so the library would
carry server settings no other client reads.

### 4. The library names the notification types

`push/sourceType.ts` moves whole and gets its type from its own table:
`export type NotificationSourceType = keyof typeof TRAITS`. The web's `NotificationSourceType` in `model/dto.ts`
stays the database's.

The compile error stays, at the calls instead of at the table: the web passes a database type to `sourceTraits`,
which fails for a type the library lacks, and compares the column with `QUEUE_ONLY` and `OUTLIVES_MEMBERSHIP`,
which fails for a type the database lacks. The comment above the table says so.

Alternative rejected: moving only the push switch and leaving the rest. That splits one table in two, and the
native inbox needs the other traits as well.

### 5. One function names the channel

`push/channel.ts` exports `PushChannel` and
`channelFor(source: NotificationSourceType | 'admin' | 'digest' | 'test' | 'uploads'): PushChannel`:

| Source              | Channel                                                             |
| ------------------- | ------------------------------------------------------------------- |
| a notification type | its `push` trait: `directed`, `comments` or `reactions`             |
| `digest` and `test` | `digest`, because the test push replaces the digest on screen today |
| `admin`             | `admin`                                                             |
| `uploads`           | `uploads-sync`                                                      |

A type this build does not know is `directed`, as `sourceTraits` already answers.

These are the channels in `add-native-app` decision 4. The web has no channels, so only tests call this for now.

Alternative rejected: a `channel` field on `PushPayload`, set by each sender. It would change what the web sends
today for a reader that does not exist yet.

### 6. Proving nothing changed

The moved tests keep their expected values. The channel test lists every notification type with its channel, as a
`Record<NotificationSourceType, PushChannel>`, so a new type fails to compile there until someone picks one. The
service worker is checked in a production build and with a real push, because no test covers the payload check in its
bundle. `apps/web/src/sw.size.test.ts` caps the built worker's size and skips when there is no build, so it runs after
the build.

## Risks / Trade-offs

- [The service worker bundle fails to resolve the package, and pushes arrive but show nothing] → The sweep
  builds it and looks for the payload check in the output; the drive sends the test push.
- [`schema.ts` loads differently and the generated security policy changes] → `npm run generate:drizzle` must
  report no changes.
- [A hand-edited merge of `package.json` with #1300 or #1364 drops an entry] → Typecheck fails on the import.
