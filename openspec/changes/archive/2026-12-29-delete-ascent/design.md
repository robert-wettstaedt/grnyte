# Design

## Context

`useAscentRow` (`apps/native/src/ascents/row/useAscentRow.tsx`) gives both lists what a row says and does. Its `onAction` calls `notYet` for all three
actions. `deleteAscent(db, { account, uuid })` queues the delete and takes the row off the device in one step. `confirm` asks, `toaster` tells.
`RefusalNotices` shows a refused write and `RowPlaceholders`, `AscentList` and `AscentsPreview` have their motion. See `proposal.md` for the why.

All reads stay as they are: synced streams, read live from the device. The write is the mutator `ascents.delete`, through the device's queue. No schema change.

Checked first against a throwaway server, with the app's own start and sender in Node: an uploaded ascent and its file stay gone after the sync, one
logged a moment ago too; a delete made offline is sent later; a region admin's delete of a member's ascent holds; a delete the server
refuses brings the row back and leaves a refusal.

## Goals / Non-Goals

**Goals:** one place asks, deletes and tells, for every list that uses the row.

**Non-Goals:** a general "ask, then do" helper. One caller does not need it.

## Decisions

### 1. `askDelete` beside the row

`ascents/row/askDelete.ts` (create) holds the whole step: `askDelete(db, { account, ascent, own, route })` asks with `confirm`, calls
`deleteAscent` with the uuid, and creates the toast, of type `info` as on the web (`success` draws a check mark on iOS). A delete that fails on the device is logged and says `error_generic_title` in an error toast, since nothing else would
report it. It is a plain function, so a Node test covers it with `confirm` and `toaster` mocked.

- Title `ascents_delete`, button `common_delete`, message `ascents_deleteConfirm` with `owner` `self` or `other`.
- The climber is `climberName(ascent)`, or `profile_unknown` while the name has not arrived.
- A route without a name is `common_unnamed`, as on its page.

`useAscentRow(reader, media, route)` takes the route's name as its third argument, which both callers have from `useRouteAscents`, and reads the database and
the account itself (`usePowerSync`, `useSignedIn`).

Alternative: each list handles `onAction`. Then two places ask the same question.

### 2. A leaving row closes up with its neighbours

`AscentList` and `AscentsPreview` animate a row that goes already. But the fade is over before the rows below have closed the gap, and for about 0.2 s the page shows through the middle of the card.
So a row between others uses `closeUp` from `useLayoutMotion`: its height follows the same spring as its neighbours. It does not fade, because the page would show through it. The last row of a section keeps the plain fade, as nothing in its card
closes over it. The leaving row starts a group's corner higher and reaches behind the row below, which may have become the first of its group.

A filter takes rows away through the same lists. Where it takes several neighbours at once, each closes up towards its own place and the page shows between them, as with the fade before.

On the route page the next ascent stands in its place at once, while "See all" is still on its way. So a ground as high as the last row, measured before the row is drawn, moves with "See all" behind the rows. Where the next ascent takes the place of the only one of its group, the ground is no higher than the one that left. An ascent and its photos come from one query: read apart, the photos could go first, and the row then starts to close from too low.

Alternative: a later fade at full height. The row then stands out below the card that has already become shorter.

### 3. The viewer closes itself once it had files and has none

`src/app/media/[id].tsx` watches the files. It remembers that it had some and closes when none are left. Before the first file it stays as it is today, so that a viewer whose files
are still on their way does not close. `close` does nothing while another page is in front, and the viewer asks again when it is back in front.

It is one effect on two values, whether files were there and are gone, and whether the page is in front, so it runs again when either changes.

Alternative: a notice in the viewer. The page behind shows already that the ascent is gone, and there is nothing to do in an empty viewer.

### 4. An admin's delete is tidying up, for now

The mutator deletes and tells the climber, which is what tidying up is. The choice and its form belong to the moderation screens (#1318). Hiding Delete on a member's ascent until
then would take a working tool from the admins; the spec records the difference instead.

## Risks / Trade-offs

- [The alert opens twice on two quick presses] -> `confirm` answers the first with nothing, so only one can delete. To check on both platforms.
- [The deleted row's button had the screen reader's focus] -> The system moves the focus on, and the toast is read out. To check with TalkBack.
- [#1810 and #1786 change lists too] -> Neither touches these files as far as their issues say. A conflict is a rebase.
