# Proposal

## Why

Choosing the existing climber "Örjan" for a route makes a second "Örjan" on the device until the save is uploaded (#1736). `applyClimbers` compares the names with SQLite's `lower`, which folds ASCII letters only, while `climberKey` and the server fold all of them.

The same function also loses a link: a climber taken off under one name and chosen again under another, as happens with the person's own account, is deleted and not put back.

## What Changes

- `applyClimbers` reads the region's climbers once and compares them with `climberKey`, as the server's `resolveFirstAscensionists` does. The person's own account still comes before the name.
- Only links that are still there are skipped when a climber is added.

Both apps use this function when a route is edited, and the web app also for a new route.

## Non-goals

- The server, which already stores the right climber.
- The look of the form.

## Impact

`packages/shared/src/entities/guidebook/route/climbers.ts` and its tests. No spec changes: the device now does what the server does.
