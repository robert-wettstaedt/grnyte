# Design

## Context

A conflict is `{ at, by, field }`: when the other save happened, the number of the person who made it (`null` once their
account is deleted), and the field's name. The web shows it with `ConflictNote` (`apps/web/src/lib/components/forms/fields/conflict/`) at the field: an avatar and the time
beside the label, and a switch Mine | name. The sentence "Anna changed this while you were editing" is there for screen
readers only.

`ChoiceField` (`apps/native/src/forms/fields/choice/`) is a label, the system's segmented control and a hint, on both
systems. Only the profile step uses it.

## Guidelines

| Page                                                                                                        | What it says                                                                                                                                                                               | Here                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| [HIG, Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls) | For closely related choices that affect one object; content of similar size in each segment                                                                                                | Two versions of one field. "Mine" beside a long name is uneven, which a person's name cannot avoid; the web has the same words                        |
| [Material 3, Segmented buttons](https://m3.material.io/components/segmented-buttons/guidelines)             | Two to five options, a check mark on the chosen one; labels short and never on two lines; not as wide as a large screen. The expressive update replaces it with the connected button group | Two, with the button `ChoiceField` has, one line per label. The form's column (640 dp) limits the width. The connected group is not in `@expo/ui` yet |
| [Material 3, Text fields](https://m3.material.io/components/text-fields/guidelines)                         | The label moves to the middle of an empty field; nothing is foreseen beside it                                                                                                             | The avatar stands outside the field                                                                                                                   |
| [HIG, Color](https://developer.apple.com/design/human-interface-guidelines/color)                           | Never color alone to tell something                                                                                                                                                        | Sentence and switch say it. No new color                                                                                                              |

**Effort and deviation:** small, none. The maintainer wants the web's avatar, and what a person understands best.

**Difference from the web app:** what happened is said once, above the fields, as a visible text. The web says it at each field, for screen
readers only. The web has the avatar and the time beside the field's label and tints a frame around the
field. Here they stand on a line of their own right above the switch, below the field. Material's label slot would take
them, but the label moves inside an empty field and they would move with it, and each kind of field would need its own way. The native theme has no warning color to tint with, and the switch is the sign that something is to choose.

## Decisions

### `ConflictField` is a `ChoiceField` with a line about the other person above it

```ts
interface Props {
  at: null | number // when the other save happened, in milliseconds
  author: null | string | undefined // their name; `null`: can no longer be named; `undefined`: not on the device yet
  label: string // the field's visible label, such as "Area name"
  name: string // the field's name; the row's test id is `${name}-conflict`
  onPick: (side: 'mine' | 'theirs') => void
  ready: boolean // the other version is on the device
  side: 'mine' | 'theirs'
  you: boolean // the same person, from another device
}
```

- **The line** (`ConflictAuthor.tsx`, `ConflictAuthor.android.tsx`): `Avatar` at 20 points and who and when, in the muted
  footnote style: "Anna, 2 minutes ago". On iPhone the avatar is hosted in the SwiftUI row with `RNHostView`, at its fixed size.
- **Who**: `queued_otherDevice` for `you`, `queued_someoneElse` without a name (also while it is on its way: it is true then
  too), else the name. Without `at` it ends there (`timeAgo(at, useNow())`, as the hook `useTimeAgo` takes no `null`). A screen
  reader hears the same as one element. The switch below is called by the field's `label`.
- **What happened** is said once above the fields, by the form: `FormScreen`'s `subtitle` with `queued_conflictCountEditing`,
  "2 fields changed while you were editing. Choose which version to keep for each." The first version said it at every
  field, which the maintainer found tiring with several conflicts. The stories show the subtitle; the form gets it in the
  next pull request.
- **Labels of the switch.** "Mine" (`queued_mine`), and the name, or "Theirs" (`queued_theirs`) for `you` and without a
  name, as on the web.
- **Not ready.** The whole control is off and stays on "Mine": SwiftUI's segmented picker cannot switch off one segment.
  Nothing is lost, as "Mine" is the only choice then. The web switches off "Theirs" alone.
- A field with a conflict stands in a `FieldGroup` of its own, with its `ConflictField` right below it, also where it is
  otherwise joined with others: the maintainer read two conflicts in one card as one. The caller groups them.
  `apps/native/AGENTS.md` gets that sentence.
- **A long name** (up to 39 characters) stays on one line and ends in "…". SwiftUI's picker does that by itself;
  Material's label needs `maxLines={1}` and `overflow="ellipsis"`, in `ChoiceField`.

The line and the labels are pure functions in `conflictWords.ts`, which has the test.

### `ChoiceField`

- `above?: ReactElement`: shown in place of the label, which is then only the control's name for a screen reader.
- `disabled?: boolean`: SwiftUI's `disabled` modifier on the picker, and `enabled={false}` on each Material button.
- Android: inside a `FieldGroup` with other fields it has no fill, so it would float between two filled fields. It takes
  the field's box from `useFieldLook` when it is not alone in its group (`PlaceContext`: not both first and last). The
  profile step's field is alone and looks as before. On iPhone every row of a section has the fill already.
- Android: the label names the group of buttons alone, not the whole box. TalkBack reads no text inside a view that has
  a label, so it skipped the line above the switch.

### `TextField` fades to another version

`version?: string`: a change of it writes the field's current `value` into the native field, which otherwise takes only the
first one. `useVersion` waits until the old text is out of sight (150 ms), writes, and lets the new text come (200 ms),
the durations that #1675 gives every fade.

- The write runs on the UI thread, where it is immediate, and then reports back. Until that report the native field still tells
  of the last version, so what it says is dropped: it would be stored as the version just chosen. A key pressed in that moment
  is lost. The report reads the field, which catches the keys typed since.
- On Android a key's event waits for the next frame and can come after the report. With a `version`, a text that the field no
  longer holds is therefore dropped too.
- Switched back before the write, the text is written at once, so that nothing typed in between stays in the field.

- iPhone: SwiftUI's `opacity` with `animation` on the field, below the label.
- Android: Compose's own alpha covers the whole Material field, and a recording showed that `graphicsLayer` with `animated()`
  did not move at all. A view in the field's own fill fades over the text's line instead. The note and the error icon stay
  outside it. Where one version is empty the label moves into that line, so the view covers the label too.
  When the text goes, Material's label animation makes the field about 8 dp taller for one frame. No form shows a `TextField`
  with an empty version: a name is never empty, and a description is another kind of field.
- A fade, not the roll of the grades: a roll says higher or lower, and one name is not higher than another.
- A form may pass `version` later and take it away: a version that comes or goes belongs to the text that is there.
- `useField.test.ts` holds these rules, with the UI thread and the timers played by hand.

### `Avatar`

`name: null` draws the `user` icon on the same disc. `undefined` stays the placeholder for a name that is still on its way.

## Motion

| What changes                    | How it moves                                                                                                                  |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| "Mine" to the name and back     | The system's own: the thumb slides on iPhone, the check mark and fill cross over on Android                                   |
| The field's text                | The old text fades out (150 ms), the new one in (200 ms). Label and field stay. Switched back before, it turns around         |
| The control becomes usable      | The system's own fade of a disabled control                                                                                   |
| The time, once a minute         | At once: a text that counts is no event                                                                                       |
| The row appears below its field | Belongs to the form that adds it (next pull request): the section's own row animation on iPhone, `useLayoutMotion` on Android |

Reduced motion: the system's controls follow the setting by themselves, and the text still
fades: nothing travels (#1675).

## Reads and writes

None. The row gets everything as props.
