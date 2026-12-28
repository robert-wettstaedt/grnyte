# Share the rules for a conflicting save

## Why

When someone else changed the same field, the server refuses a save and names the fields, who changed them and when. The web's
forms then offer Mine or Theirs. The native area form shows only the reason, and saving again is refused again (#1652). Before
the native form can offer the choice, it needs the names of the fields and the web's rules. Both come first, on their own,
because they show nothing on screen.

## What Changes

- `packages/shared/src/forms/conflicts.ts` gets the rules that hold in both apps, taken from the web's `conflicts.svelte.ts`
  and `seed/was.ts`: a later refusal of a field replaces the earlier one, a save past a conflict names the stored value as the
  one it replaces, a value equal to theirs is theirs, and how the kept conflicts are read.
- The web's `createConflicts` uses them and behaves as before.
- `saveQueued` in the native app answers a refused save with its conflicts, beside the reason.

What stays on the web: the switch between the two sides. It is written for Svelte's state and serves topo lines, a refused edit
opened again and Undo, which the native forms do not have. The native form gets its own with its component.

No URL, remote function or table changes, so nothing is client-breaking.

## Non-goals

- The component and its use in the area form: the second pull request of #1652.
- Opening a refused edit from its notice (#1475).
- Conflicts in topo lines and pins.
