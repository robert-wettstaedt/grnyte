# Design

## Context

- `saveQueued` answers `{ conflicts, refusal }` for a refused save. `useQueuedSave` hands only `refusal` to the form, whose
  field or dialog then shows it.
- A conflict is `{ at, by, field, line? }` (`Conflict` in `packages/shared/src/queue/queue.ts`): `at` an ISO time or `null`, `by`
  the number of a person or `null`.
- A queued save writes the row on the device at once and marks it `pending = 1`. After a refusal the server's copy replaces
  it, which ends `pending`. Only then the device holds the other version.
- `saveArea` sends `was`: the fields that differ from what the form opened with (`seed`), with those old values. The
  server refuses a field whose stored value is no longer `was`.
- The web keeps the same state in `createConflicts` (`apps/web/src/lib/components/forms/seed/conflicts.svelte.ts`).

## What the web does, and what differs

Same: the count above the fields, who and when, "Mine" and the name, the other version off until it is on the device, a
text typed over the other version becomes the own one, a text equal to the other version shows as theirs, and "Mine" brings the
last own text back.

Different: the web's line slides in with a warning color; the native line is the form's `subtitle`, without a color, as
settled with `ConflictField`. The cards split, as the maintainer chose. And a third save in between is not overwritten
unseen (see `choices.ts`).

## Decisions

### `choices.ts`: the rules, without React

```ts
/** One field that someone else changed meanwhile, and what is known of both versions. */
export interface Choice<Value = unknown> extends Conflict {
  mine: Value // the person's own version
  picks: number // how often a side was pressed
  theirs?: Value // the version the person is shown. Missing until the server's copy is on the device
}

refused(held, fresh, values): Choice[] // after a refused save. Built on `joinConflicts`
arrived(held, stored): Choice[] // `theirs` for each choice that has none yet
typed(held, change): Choice[] // after a change of the form's values
picked(held, field, side): { held: Choice[]; value } // after a press
shown(choice, value, who, pick): FieldConflict // what the field and its `ConflictField` get, for the hook and the stories
sideOf(choice, value): Side // derived, never stored: "theirs" when `theirs` is there and `isTheirs(value, theirs)`
seedPast(held, seed): Values // `conflictBasis` with each `theirs`, or what the refused save named while that is missing
asked(held): Partial<Values> // the fields without `theirs` yet, with what their refused save replaced
lineOf(held): string | undefined // the line above the fields
```

- **The side follows from the value**, so it cannot go stale: the text of the other version shows as theirs, any other as
  mine. Until `theirs` is there the side is "mine" and the control is off.
- **`mine`** is the field's value at the refusal, and then each value that is not `theirs`. So it is always set, and typing the
  other version by hand and pressing "Mine" brings the last own text back.
- **`theirs` is kept as it first arrived**, not read again. It is what the person saw when they chose, and it is what the save
  sends as `was`. If a third save changes the row before this one, `was` no longer fits: "Mine" is refused again and shows
  the new version, and with the other version chosen nothing is sent, so the third save stays. Reading the newest row
  would overwrite the third save unseen. The web does that today; it gets its own issue.
- **A second refusal of the same field** drops `theirs`, keeps `picks`, and takes the field's value as `mine`. A field that
  showed theirs is not sent, so the server cannot refuse it.
- `picks` is part of the field's `version`. A side that changes because someone typed must not write into the field again.

### `useConflicts`: the state, for every edit form

```ts
function useConflicts<Values extends Record<string, unknown>>(form: {
  onChange: (change: Partial<Values>) => void
  seed: Values // what the form opened with
  stored: Values | undefined // the row as it is on the device. `undefined` while the server's copy is on its way
  values: Values
}): {
  add: (conflicts: readonly Conflict[]) => void
  fields: FieldConflicts<Values> // by field: `choice` for its `ConflictField`, `other` and `version` for the field
  onChange: (change: Partial<Values>) => void // the form's `onChange`, through `typed`
  seed: Values // what the next save replaces
  subtitle: string | undefined
}
```

- The time is parsed with `ms` (`packages/shared/src/powersync/rows.ts`): a conflict has ISO text, `ConflictField` takes milliseconds.
- The names come from one query over `users` for the people the conflicts name (stream `members`, asked with `useSynced`):
  a name that is missing once the stream has arrived is `null`, before that `undefined`. `you` is `by === reader.id`.

### The row stays live

`useFormRow` keeps the first row it finds, so that a deletion elsewhere takes no form away. `AreaSteps` therefore also
watches the area with `useQuery` (stream `map`), with the columns of `areaRow`. `stored` is `undefined` while `pending = 1` or without a row.

### Saving, and what a refusal feels like

- `useQueuedSave` gets `onConflicts?: (conflicts) => void`. For a refusal with conflicts it calls that, answers no
  `refusal` (the row at the field says more than the sentence), and calls `saveFailed()` itself: `useFormCheck` does so only
  for a `refusal`. Without `onConflicts` everything stays as it is.
- `add` reads the count out (`AccessibilityInfo.announceForAccessibility`), at each refusal and not when the text changes, so the second
  one is heard too. `useAnnounce` listens to the text and would stay silent.
- A second refusal of the same field is seen as well: the line then says that the field changed again. The choice goes off until the
  new version is there and the time is new, but the review saw that nobody notices those: the copy is there within 0.2 seconds.
- While the other version is not there yet, a save names the field in `was` even when it reads as before (`asked`). Skipped as
  unchanged, the form would say "Saved" although the server holds another text. The server refuses it again, or takes it when
  the other person has put the old text back.
- `saveArea` gets the finished `was`: `replaced` with the `seed` of `useConflicts`, and `asked`. With the other version chosen the field equals its seed and is not
  sent. When nothing is left to send, the form closes as saved.
- The guard against leaving compares with the same seed.

### Cards

`AreaFields`: without a conflict both fields are in one `FieldGroup`, as now. With one, each field has its own, and a field
with a conflict has its `ConflictField` right below it. Two fields make "each its own" and "each conflict its own" the same.

The cards join again only when the form is opened anew.

### `PageField` fades to another version

`version?: string`, as on `TextField`. JavaScript owns the preview, so nothing waits for a native field: `usePageField` keeps the
old text until it is out of sight (150 ms), then shows the new one (200 ms). iPhone: SwiftUI's `opacity` with `animation`, as in
`TextField`. Android: `AnimatedVisibility`, as in the grade and star rows. With the system's animations off Compose drops that fade,
so the text is exchanged at once there. The two durations and the hook stand in `fields/fade/`.
Tried first: the view that covers a `TextField` on Android over this row too. It covered the first line of a hint of two lines, and Expo UI has no safe way to measure
the text: its `onSizeChanged` reports from inside Compose's measuring, which `HostView` avoids because it can crash.

`other?: string` is the version that is not shown. The row keeps the height of the taller one, so that the choice stays under
the finger. Tried first: a card that changes its height. SwiftUI moves the rows of a `Form` in one frame then, over the text.

## Motion

| What changes                           | How it moves                                                                                                        |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| The line above the fields appears      | The fields move down. On Android it fades in. On iPhone it is there at once: SwiftUI fades no section header        |
| The line changes                       | iPhone: a cross-fade. Android: the new one fades in                                                                 |
| One card becomes two, with the choice  | The name's card stays and grows, the choice fades in. The description's card is a new one: it fades in at its place |
| The name and the description's preview | Old text out (150 ms), new one in (200 ms), also with reduced motion. On Android the preview then changes at once   |
| The choice becomes usable, or goes off | The system's own fade of a disabled control                                                                         |
| A side that follows what is typed      | The control's own movement. The text stays                                                                          |

- **Android**: `FormBody.android.tsx` (the line, and what stands below it) and `FieldGroup.android.tsx` (card and rows) use
  `useLayoutMotion`. A form that opens must not play it: `skipEntering` holds the fades back, and a
  `FieldGroup` moves its fields only with `moves`, which `AreaFields` sets while a conflict stands. Compose reports its heights
  late, so a form that moved from the start would slide its fields apart.
- **iPhone**: `animation` on the `Form` in `FormBody.tsx`, tied to the length of the line, so that a second conflict moves too.
  SwiftUI's own row animation does the rest, as the recording of task 2.1 shows. Left out with reduced motion.
- **If a system can only jump**, it jumps on that system and the maintainer is shown the recording, with the alternatives.
- **Reduced motion**: `useLayoutMotion` has no fades then, so line and cards are there at once. #1675 changes that hook for the
  whole app, and this form follows without a change.

## Guidelines

Pages opened on 2026-12-28.

| Page                                                                                                    | What it says                                                                                                                          | Here                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [HIG, Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback)                 | Show why something could not be done, near the items it is about; alerts only for critical news; more than one kind of feedback       | The choice stands at its field, no dialog. Text, haptics and a spoken line                                                                                    |
| [HIG, Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | The grouped style separates groups by space                                                                                           | A card for each field and its choice                                                                                                                          |
| [Material 3, Text fields](https://m3.material.io/components/text-fields/guidelines)                     | An error stands below the field it is about and pushes the next connected field down. Connected fields join again once it is resolved | Below its field. **Different:** the fields come apart, as the maintainer chose, and stay apart until the form closes, so that a switch does not move the page |
| [Material 3, Lists](https://m3.material.io/components/lists/guidelines)                                 | Gaps separate a list into items and groups                                                                                            | The gap between two cards is the form's own                                                                                                                   |

**Effort: medium. Deviation: small**, the one above. No new control.

## Risks

- The form was closed while the save waited: the refusal is left to `RefusalNotices`, as now.
- A device that never gets the server's copy keeps the choice off. "Mine" can still be saved, is refused again, and the
  form says so again. The web does the same.
