# Plan review

Status: clean (2026-12-28)

## Rounds

1. `7262055e41a2c1bd79026b259e7528efd32bea25`: reader and grounding. No blocker, no major. Every claim about existing code holds.

**What this proposes** (reader)

- The native app gets a form at `/blocks/<id>/edit` for a block's name and description. Both are optional, and it works offline.
- The form opens from "Edit" in a "More" menu, which open blocks on the map get for the first time. The menu's other entries say "not built yet".
- The parts of the area form that are not about areas move to `forms/edit/`. The area and block forms then only supply their own read, save, permission and texts.
- A save goes through the existing `blocks.update` mutator and never names the location.

**How the existing system works, per this plan** (reader)

- The area form edits the same two fields. Its layout holds the changes and the save for all its pages.
- A device row has a server number (`nid`, negative until uploaded) and a uuid.
- An edit sends `was`, the opening value of each changed field. The server writes a field only while it still holds that value; otherwise the form offers both versions.
- The block queue entry is already shared and writes the location only when `was` names `pin`. The place's sheet already treats `/blocks/<id>/edit` as a form.

## Findings

| #   | raised by | file:line        | severity   | claim                                               | status     | reason                  |
| --- | --------- | ---------------- | ---------- | --------------------------------------------------- | ---------- | ----------------------- |
| P1  | grounding | tasks.md 1.1     | apply-note | `stories.test.ts` is red between 1.1 and 1.2        | apply-note | under 1.1               |
| P2  | reader    | spec.md:44,63,77 | apply-note | four behaviours of the area's spec have no scenario | apply-note | under 2.2               |
| P3  | reader    | tasks.md 1.1     | apply-note | no check of a name conflict with an empty version   | apply-note | under 1.1               |
| P4  | reader    | tasks.md 2.6     | apply-note | the line on edit forms and two comments go stale    | apply-note | under 2.6               |
| P5  | reader    | design.md:17     | apply-note | "pin" in prose where CONTEXT.md says "location"     | apply-note | under 2.2               |
| P6  | reader    | tasks.md 3.4     | apply-note | the Android scope is stated twice                   | nit        | it means the phone only |

## Subtraction and test order

Removable code in what the change touches: `AreaContext`, `AreaForm`, `AreaFields` and `AreaDescription` go with 1.2. Nothing else there is dead.
Written first and seen red: 2.1, 2.2, the start by link in 2.3, and the block's `owner` in 2.4. 1.x moves code under its present tests.
