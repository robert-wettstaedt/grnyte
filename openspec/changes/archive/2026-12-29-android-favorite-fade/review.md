# Plan review

Status: clean, 2026-12-29

Round 1: `875678a7a`. Round 2: `fe917b319`, converged: its one major finding came from a fix of round 1 and is an apply note.

## Paraphrase, round 1

**What this proposes.** On Android, switching Favorite on or off should fade its ground, icon, word and number together in 150 ms instead of changing in one frame. The ground becomes a React Native view with a Reanimated color transition, inside Material's toggle and clipped by the toggle's moving corners. Two complete faces (off and on) lie over the button and swap opacity on the same curve. The leaving face keeps its old number. Reduced motion makes the change instant. iOS, the corners, the width and the other buttons stay as they are.

**How the existing system works.** `TileButton.android.tsx` draws Favorite as a Compose `ToggleButton`, which animates its corners but sets its colors at once. Its fixed padding is too wide for a tile without a word. For that case `ActionTile.android.tsx` lays `TileFace` over it in a second host that takes no press and is hidden from TalkBack. Where Favorite is the row's first action it has its word, and the face is inside the toggle. `TileIcon.android.tsx` keeps both icons mounted and shows one. Saved state and count come from the synced stream on the device.

## Paraphrase, round 2

**What this proposes.** On Android, pressing Favorite on or off should fade its ground, icon, word and number together in 150 ms on Material's "expressive fast effects" curve. With reduced motion it changes at once. The ground becomes an oversized React Native view with a Reanimated color transition. It sits in a Compose `Box` inside Material's toggle, so the toggle's moving corners clip it. Two mounted `TileFace`s, off and on, lie over every tile that switches and swap opacity on the same curve. The leaving one shows the previous number from `useBefore`. A tile with its word keeps a transparent face inside the toggle, for its width and for TalkBack. iOS, the corners, the width change and the other buttons stay as they are.

**How the existing system works.** `TileButton.android.tsx` draws Favorite as a Compose `ToggleButton`, which animates its corners but sets its colors directly. The toggle's fixed padding is too wide for a tile without a word. For that case `ActionTile.android.tsx` lays `TileFace` over it in a second host that takes no press and is hidden from TalkBack. Where Favorite is the row's first action it has its word, and the face is inside the button. `TileIcon.android.tsx` keeps the outlined and the filled icon mounted and shows one, because Compose shows nothing while it loads a changed icon. Favorites are read from the device's synced stream and written with `saveFavorite`.

## Claims

Checked at `875678a7a`: all hold, except `matchParentSize` directly in the toggle (#P1) and "the only button that switches" (#P2). Material's curve was then read on its own page.

## Findings

| #    | raised by         | file                | severity   | claim                                                                                | status     | reason                                                          |
| ---- | ----------------- | ------------------- | ---------- | ------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------- |
| #P1  | grounding, reader | design.md           | blocker    | `matchParentSize` does nothing directly inside `ToggleButton`                        | fixed      | A `Box` in the toggle holds the ground and the transparent face |
| #P2  | grounding         | design.md           | blocker    | The map's locate button is a toggle too                                              | fixed      | "Of the action row"; the locate button is named as out of scope |
| #P3  | reader            | design.md, tasks.md | major      | `tile/` would hold eight modules                                                     | fixed      | `tile/switching/`                                               |
| #P4  | reader            | design.md, tasks.md | major      | `faceCounts` repeats `useBefore`                                                     | fixed      | `useBefore`, no new rule                                        |
| #P5  | grounding         | design.md           | apply-note | A changing icon in the transparent face makes the button jump                        | fixed      | It always has the outlined icon                                 |
| #P6  | grounding, reader | design.md           | apply-note | Which `useReducedMotion`, and the curve as a function                                | fixed      | Both named                                                      |
| #P7  | grounding         | design.md, tasks.md | major      | `src/stories.test.ts` fails: `TileFace` has no story and is used from another folder | apply-note | Under 1.2                                                       |
| #P8  | reader            | tasks.md            | apply-note | One icon makes `TileIcon.android.tsx` a copy                                         | apply-note | Under 1.2: deleted                                              |
| #P9  | reader            | design.md           | apply-note | The toggle still needs a face with the word                                          | apply-note | Under 1.2                                                       |
| #P10 | reader            | design.md           | apply-note | The two icons lie apart where the width changes                                      | apply-note | Under 1.2                                                       |
