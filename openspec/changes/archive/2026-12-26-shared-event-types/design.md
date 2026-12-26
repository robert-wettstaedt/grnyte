# Design

## Context

See `proposal.md`. Each part is a type with a few plain functions. The only tie to the web is Zero's row type, in
`dto.ts` and `mapper.ts`.

## Goals / Non-Goals

- One home for each part: no copy and no re-export on the web.

## Decisions

1. **`object.ts` writes the verbs and columns out.** The web's `dto.ts` ties `EVENT_OBJECT_COLUMNS` and the verb to
   Zero's row today. The library cannot import that type. The web needs no check of its own for it: its queries, its
   mapper and `event.server.ts` use the columns and the verb on the row, so they stop compiling when the database renames
   a column or gets a verb the shared list lacks.
2. **`toReaction` and `toComment` stay.** They name a deleted author with a compiled message. The chips take the
   finished name.
3. **`accolade.ts` is split.** The stored form moves, `deriveAccolade` stays with its history rules and imports the
   type.
4. **What stays in the web's `dto.ts`:** `EventCategory` and `contributorSchema`.

## Risks / Trade-offs

- `objectOf`, `isAscentEvent` and `reactionChips` have no test of their own today. Each gets one, or the move would have
  no proof in the library.
- The fallow baselines name files by path. An entry whose file git sees as renamed is renamed with it. A finding that
  shows up new, because its file was split, is fixed or ignored in place with a reason. Entries are never added.
