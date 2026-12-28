# Say "ascent" instead of "climb" in the native feed's code

## Why

The native feed's code calls an ascent a "climb" (#1700). `CONTEXT.md` does not have that word, and it is ambiguous: copy
uses it for a route, and some comments use it for the day somebody was there.

## What Changes

- In `apps/native/src/feed`, every name, comment, story and test that means an ascent says so. `Climb.tsx` becomes
  `AscentItem.tsx`, next to `PlaceItem.tsx` in the folder for places, `ClimbReader` becomes `AscentReader` and `spokenClimb`
  becomes `spokenAscent`.
- The row's test id becomes `feed-ascent-<id>`, because the route page's rows already use `ascent-<id>`.
- `CONTEXT.md` gets an entry for **ascent**, and its **accolade** entry follows it, as does the feed part of
  `apps/native/AGENTS.md`.

Nothing visible changes. No URL, remote function or table changes, so nothing is client-breaking.

## Non-goals

- `climbedAt`, `climber` and "Climbed on Dec 20": the verb and the person.
- Copy that people see.
- `packages/shared` and `apps/web`.
