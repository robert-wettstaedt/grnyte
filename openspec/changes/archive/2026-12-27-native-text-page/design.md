# Design

## Checked before building

| Option                                                                                        | Result                                                                                                            |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Expo UI                                                                                       | Only `TextField`. SwiftUI's `TextEditor` is not there, and `TextField` with several lines hides the caret (#1559) |
| React Native's `TextInput` with `multiline`                                                   | Taken: the system's own text view on both                                                                         |
| [Apple, Text views](https://developer.apple.com/design/human-interface-guidelines/text-views) | A text view for long, editable text                                                                               |
| [Apple, Modality](https://developer.apple.com/design/human-interface-guidelines/modality)     | Pages inside a modal follow one path, with a way back                                                             |

## Decisions

- The row is one button, built on `FieldRow` with an arrow as its control. The start of the text stands below the label in
  the muted color, as the chosen value of the app's other rows that open a page. The note stays the last line.
- A screen reader hears the label, the whole text as the value and the note as the hint.
- `TextPage` takes the focus when it appears, because the page has one thing to do.
- It is uncontrolled, as every text field of the app. iOS writes `defaultValue` into the field again when the text's color or
  size changes, so the page passes the current text at that moment.
- The text view scrolls itself and the page pads itself by the keyboard's height. `useKeyboard` reads the keyboard for this
  page and for `FormBody`. On iOS it also pads itself by the bar's height: the text view makes room for the bar only once its text is long enough to scroll.
- iOS follows the caret while typing, but not when the page gets shorter, so the caret of a long text stayed behind the
  keyboard until the next key. The page gets shorter before the keyboard moves and sets the selection again once it has
  arrived, which scrolls to it. Earlier calls have no effect.
- Not a `ScrollView` around an input that grows: it lost the caret when a line wrapped at the end.
- On iOS the page counts only the part of its window that the keyboard covers: an iPad's window can end above it.
- The iOS page has the system's own background, which is raised in a sheet as the form's is.
- On a wide window the text keeps 640 points, by padding inside the text view, so it also scrolls from the page's edges.

## State changes the reader sees

| Change                          | How it moves                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| A press on the row              | The system's own highlight or ripple                                                                          |
| The page comes and goes         | The stack's own push, from the form that uses it                                                              |
| The keyboard comes              | The system's own; the text area ends above it without a motion, and on iOS the text then scrolls to the caret |
| The text scrolls with the caret | The system's text view                                                                                        |
| The row's text changes          | No motion: it happens behind the page                                                                         |
