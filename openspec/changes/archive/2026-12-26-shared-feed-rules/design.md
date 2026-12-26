# Design

## Context

See `proposal.md`. The rules are plain functions, but they reach into the web for the message key type, resolved
messages, display names and authors, the media, route and topo types, Zero's verb type, and the change rules that need
the `diff` package.

## Goals / Non-Goals

- The app can import grouping and card without loading web code or `diff`.
- The snapshot of all cases (`cases/__snapshots__`) stays byte for byte the same. It proves the sentences, not the
  changes of an import (decision 3).

## Decisions

### 1. Where things go

| Shared module                              | From the web                                                                                 |
| ------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `i18n/messages.ts`                         | `MessageKey`, from the catalogue's own keys without `$schema`                                |
| `media/word.ts`                            | `MediaWord`, `storedMedia` (`change/change.ts`), `mediaWord` (`guidebook/file/model/dto.ts`) |
| `entities/feed/event/item.ts`              | `model/mapper.ts`: the types `EventListItem`, `EventChangeItem`; `CardEntity` (decision 2)   |
| `entities/feed/event/grouping.ts`          | `feed/grouping.ts`                                                                           |
| `entities/feed/event/entity.ts`            | `model/entity.ts`: refs, keys, `eventRefs`                                                   |
| `entities/feed/event/card/` (four modules) | `card/text/line.ts`, `card/text/verbs.ts`, `card/cardView.ts`, `card/card.ts`                |

`ChangeKind` and `PairFormat` go with the catalogue, which declares them. So do the icon names of the change lines,
written out there: the web's `Icon` checks them, and the app does not draw those lines. `edit.server.ts`, which stores the word for a
photo or a video, imports the shared `mediaWord`: reader and writer keep one test for it.

### 2. Generic over the entity, not one shared entity

The web's card needs its `MediaFile`, `RouteListItem` and branded `DisplayName`; the app has a `MediaFile` of its own.
The rules read only a few fields, so `item`, `grouping` and `card` take the entity as a type parameter that extends
`CardEntity`: `name`, `climberFk`, `climberName`, `climbedAt`, `ascentType`, `ascentGradeFk`, `ascentRating`,
`temperature`, `humidity`, `note`, `accolade`, `geolocation`, and `files` with `id` and `bunnyStreamFk`. `AscentType` is
written out in `item.ts`: the library has the four values only inside the form's schema. What a caller puts in comes out
again with its own type. `EventEntity` and `EntityRoute` stay in the web's `model/entity.ts`, which keeps nothing else.
The web names `EventEntity` where it builds or reads more than that: `HydratedRow.svelte`,
`NotificationRow.svelte` and the card.

`bunnyStreamFk` is the column's name. The app's `MediaFile` calls it `guid`, so the app's mapper (#1577) sets both.

An actor is `{ id, name }`, written out in `item.ts`. The web's `Author` satisfies it as it stands.

Rejected: one shared `MediaFile`, which would touch every gallery of both apps, and moving `DisplayName`, whose module
about 55 files import.

### 3. "Show changes" stays outside

`cardView` calls `changeViews` today. The shared one does not. The web's `card.ts` stays as a thin function that calls
the shared `eventCard` and adds `changes`, from the shared lines and entity map. An import never has any: `cardView`
returns early for a batch today, so the thin function gives a batch an empty list. No case in the snapshot would show
the difference, so a test does. `diff`, topo drawing and distances stay out of the app, and the web's components keep
their import.

### 4. No compiled message in a rule

`accoladeOf` fills a missing route name with "Unnamed" and `projectBanner` resolves a message. The shared card passes
the raw name on and says which claim it is; the web's `card.ts` fills the name and keeps `projectBanner`.

### 5. Tests

| Test                                               | Where                                              |
| -------------------------------------------------- | -------------------------------------------------- |
| `grouping.test.ts`, `entity.test.ts`               | moves whole                                        |
| `cardView.test.ts`, `card.test.ts`                 | moves, but what asserts `changes` stays on the web |
| `verbs.test.ts`                                    | moves, but two tests stay on the web               |
| `line.ts`                                          | gets its first test in the library                 |
| The case wall, its coverage test, the change tests | stay: they check the web's sentences and writers   |

The two of `verbs.test.ts` that stay compare the ascent types with the database's enum, and decode every declared field
through `changeViews`. The builders `emit/fixture.ts` and `card/text/line.fixture.ts` move as `*.harness.ts`, which the
library's own typecheck and its mutation run leave out. A web half stays at the old place: `eventRow` of the first, `changes()` and the people of the case world of the second.

`cardView.test.ts` swaps the time zone, which fails in Stryker's worker threads. The web's Stryker config leaves it out
for that. The entry goes, and the shared package gets the same: a Vitest config for Stryker that leaves the moved test
out. `relativeTime.test.ts` swaps the zone there too, but its cases also hold in UTC.

### 6. The lint baselines follow the files

Both fallow baselines name files by path and fail on a stale entry. Files are moved with `git mv`, so that CI's
`baseline-moved.mjs` sees a rename and the entry is only renamed. `card.ts`, `entity.ts`, the builders and the split
tests keep a file at the old place, so git sees none there: a finding that shows up new is fixed or ignored in place
with a reason. Entries are never added.

## Risks / Trade-offs

- A type parameter in nine types reads heavier. It has a default, so a rule that does not care never names it.
