# Design

## D1. "No value yet" is part of every field's props

`value: Value` moves out of `FieldProps` into a union of its own, `Held<Value>`:
`{ waiting?: false; value: Value } | { waiting: true; value?: undefined }`. Each field's props intersect it last,
because `Omit` and `Pick` of a union lose what ties `waiting` to `value`; a type test holds that. It is a type and not a
convention, because `undefined` already means "empty" in the optional fields. It covers every field that an edit form
shows, also those with props of their own: tags, first ascensionists, temperature and location. The choice, the menu and
the switch keep a plain `value`: no form of an unread row draws them. In that state:

- text and number fields: disabled, no prompt, no cross;
- rows with a page or a sheet: the label alone, no "Add" or "None", no chevron, not pressable;
- a required date: no picker and no "Choose";
- the ascent type: four tiles, none chosen, disabled;
- the location: one row with its label, as the ways to set one or the map would say whether there is one;
- hints stay, and every row keeps the height it has without a value; it grows only by the lines its value needs.

`useCheck` gives a waiting field its hint and never an error. The text that arrives is written by `useVersion`, which is
told that the value waits: that is its state "a write is still to come", and it writes once the value arrives. The
number field keeps its text itself and follows the same rule. The first text is written without the fade between two
versions: there is nothing to fade from. What the field reports meanwhile is not typed text: the test also checks that
nothing was reported to the form.

A refusal is about a value. `useEditForm` hands one out only together with its values, so that the field it names can
claim it; a field that still meets one while it waits counts it from the value's arrival. A text field that waits
passes no version on, as the page row does.

In large text a waiting row with a sheet is lower than an empty one by the line of "Add", which it does not draw.

The location cannot keep its height when its value arrives. Its `first` spot is the first value that is not waiting, or
the arriving one would count as a change.

## Options checked first

SwiftUI's `disabled` and Compose's `enabled` cover the text fields, buttons and pickers. Compose has neither for a row
that is pressable as a whole (`clickable`), so a waiting row leaves `clickable` out, as `LocationRow` does while it is
busy, and TalkBack reads its label as text. The ascent type on Android is React Native's button, which has `disabled`.
SwiftUI's `redacted(reason: .placeholder)` draws grey bars, which is for the next change.

## Look

A waiting field is its label in a row of unchanged height, with the system's disabled look where the system has one.
Effort: small. Deviation from HIG, Material and Expo UI: none, every part is the system's own disabled or plain-text
state. Alternatives: grey bars (`redacted`, the later change under #1926), or hiding the rows (the form would jump when
the values arrive). Recommended and built: the label alone.

## What the person sees change

| Change                                                 | How it moves                                                                     |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| A value appears in a text or number field              | No motion: the first text has nothing to fade from                               |
| "Add", "None", a value and the chevron appear in a row | No motion: they arrive with the whole form, as on a form that opens with its row |
| The ascent type's tile becomes chosen                  | Its ground fades in, as when a type is chosen by hand                            |
| The location grows from one row to its ways or map     | No motion of its own: the list lays out as on first draw                         |

On iPhone every value of a form arrives in the same frame, so it is one change of the page, not one per field. On
Android the rows take a few frames to settle. Moving it is
part of the grey bars of #1926, which replace this state's look.
