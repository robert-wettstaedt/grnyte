# Design

## Context

`packages/shared/src/entities/device/mergeFields.ts` already holds what the sheet and the server share (`conflicts`,
`resolved`). See `proposal.md` for the why.

## Goals / Non-Goals

**Goals:** one copy of each rule. **Non-Goals:** a new interface; names and arguments stay.

## Decisions

- **Place:** `entities/guidebook/merge/`, where `apps/web/AGENTS.md` puts an entity's rules, as `sides.ts` and
  `preview.ts`. `entities/device/` holds the optimistic writes, which these are not.
- **Labels stay message keys**, typed by the shared `MessageKey`. Each app resolves them.
- **`preview.device.server.test.ts` stays in `apps/web`:** it loads a device from Postgres with the web app's harness.
- **`nameBeside(side, other)`** is the function for equal names, out of the component so that it has a test.
- No synced read, server read, mutator or remote function changes, and no schema.

## Risks / Trade-offs

- [#1995 changes `moves.ts` and `MoveSheet.svelte` too] → this touches one import line in `moves.ts`, and whoever lands
  second rebases.
