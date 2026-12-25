# Design

Paths are under `apps/native/src/`, `modules/caret` is `apps/native/modules/caret`. Reads and writes: none, a field only holds its form's value. Schema changes: none.
No text for the user is added.

## Guidelines read

| iPhone                                                                                                                                                                           | Android                                                                                                                                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Text views](https://developer.apple.com/design/human-interface-guidelines/text-views), [Text fields](https://developer.apple.com/design/human-interface-guidelines/text-fields) | Text fields: [overview](https://m3.material.io/components/text-fields/overview), [specs](https://m3.material.io/components/text-fields/specs), [guidelines](https://m3.material.io/components/text-fields/guidelines) |

Apple wants a field's size to match the expected amount of text, and lets larger content scroll. Material lets a
multi-line field start compact and grow.

## Where the design differs from them

1. **Android, three lines from the start.** Material's growing field starts with one. Three lines show that several are
   welcome, and both systems look alike.
2. **Android, the note ("Optional", a hint or an error) inside the fill.** Material draws it below. Settled in #1499 for every field.

## The field

`TextField` takes `multiline`. It is the same component: label, note, error, focus and `useField` stay as they are.
It is for the `kind` `text` only, the others hold one line by nature.

|               | iPhone                                                                 | Android                                                         |
| ------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------- |
| Several lines | SwiftUI `TextField`, `axis="vertical"`, `lineLimit`                    | Material `TextField`, `minLines`, `maxLines`                    |
| Return key    | A new line. `onSubmit` is left out, because with it the key adds none. | `imeAction: 'default'`, any other action takes the key's place. |

- **Height** (`text/lines/lineRange`): from 3 lines up to 12, then it scrolls inside. In a compact window (a phone in
  landscape) at most 3 on iPhone and one on Android, where the keyboard leaves room for the label and a line and the page
  does not follow the caret. Large text divides the upper limit, down to a single line. The field starts at 3 lines, or at
  the upper limit where that is lower. On Android it also never gets taller than the page above the keyboard, so its
  lower edge and the line being edited fit in together.
- `next` has no effect: the return key has another job here. The next field is reached with a tap.

## The line being typed stays above the keyboard

Measured with the field as the last of seven: from the second line on, the text went behind the keyboard, on iPhone in
portrait too. SwiftUI scrolls a `Form` to a field that takes the focus, but not as the field grows, which others
[report](https://developer.apple.com/forums/thread/835332) too.

- **iPhone.** A local module, `modules/caret`, scrolls the page to the caret (`UIScrollView.scrollRectToVisible`). It is
  called after each change of the text and when the keyboard has opened, which it also does after the phone is turned
  (`text/lines/useCaretInSight`). An app built before the module leaves the page where it is and does not crash.
- **Android.** The form's page is a React Native `ScrollView`. `FormBody` offers `InSightContext`, and the field asks for
  itself to be shown down to its lower edge whenever its box changes while it has the focus. The field is measured within
  the page's content, so a scroll that is still running does not matter. When the keyboard opens, Android scrolls to the
  field by itself, which works because the field is never taller than the page. Turning the phone closes the keyboard there, in the one-line field too.

Checked before writing the module, all in Expo UI, on the simulator: `defaultScrollAnchorForRole('bottom', 'sizeChanges')`
and `scrollPosition` with an `id` on the row. Neither moves a `Form`. Expo UI has no `ScrollViewReader`. React Native's own
`TextInput` was not taken: it would need its own look, font scaling and accessibility next to the system's fields.

## What moves

| Change                     | Motion                                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| The field grows by a line  | At once, as the systems' own fields do: motion would trail the typing.                                        |
| The page follows the caret | iPhone: the system's scroll animation, at once with reduced motion. Android: together with the line, at once. |
| The placeholder gives way  | At once, as in the one-line field.                                                                            |
| Label, focus, error        | As in the one-line field: Material moves its label, SwiftUI's stays.                                          |

With reduced motion nothing new moves.

## Tests

The app has no component test runner, only pure helpers are tested in Node. `text/lines/lineRange` is one: the text size and
the lines that fit in, the lines to show out. Stories and the devices show the rest.
