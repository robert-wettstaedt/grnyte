# Design

Native paths are under `apps/native/src/`.

## Context

Both ascent forms draw the same `AscentFields` over the same values, `AscentEdit` (`ascents/form/device/editedAscent.ts`). The
values go by the server's names with `null` for nothing, because a conflict names a field that way. `logAscent` and `saveAscent`
queue a write, `refusedAscent` turns a refused one back into values. The queue entries of `ascents.create` and
`ascents.update` in the shared package write both conditions on the device already.

`NumberField` with a `step` is a text field with the system's stepper on iPhone, and with minus and plus on Android. It writes
its `value` into the text once, when it appears. Its text is its own after that.

Reads are the synced table `ascents`. Writes are the two existing mutators. No remote function and no schema change.

## Goals / Non-Goals

**Goals:** both fields in both forms from existing parts, and the web's ranges, steps and rounding.

**Non-Goals:** the forecast (#1542, #1858), and another control for a number.

## Guidelines

| Page                                                                               | What it says here                                                                            |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [Steppers](https://developer.apple.com/design/human-interface-guidelines/steppers) | A stepper stands beside the field with its value, paired with a text field for large changes |
| [Text fields](https://m3.material.io/components/text-fields/guidelines)            | The unit is a suffix, "Optional" is supporting text                                          |

Effort small. No new deviation: the control is the merged `NumberField`, whose own deviations were settled in #1499 (on Android
the two buttons in a text field, because Expo UI has no scroll field; on iPhone no clear button beside the stepper).

## Decisions

### The values

`AscentEdit` gets `humidity` and `temperature`, each `null | number`, the temperature in Celsius. Every place that lists the
fields follows: the query and `toEditedAscent`, `logAscent`, `saveAscent` with `replaced`, `refusedAscent`, and the empty values of
`AscentSteps` and `AscentEditSteps`. The args send them as text, as the grade is. "0" is a value there, and only an empty text is nothing.

`saveAscent` sends each only where it changed. A stored value can lie outside of what the schema takes, and an edit of the notes
must not be refused for it.

### The temperature in the reader's unit

`temperatureField(locale, imperial)` in the shared package has the range, the step, the unit and both conversions. New in
`ascents/form/conditions/`:

- `temperature.ts`: `shownIn(field, stored)` and `storedFrom(field, shown)`, both rounded, both never a minus zero.
  `draftOr(field, stored, typed)` says which number the field shows.
- `TemperatureField.tsx`: a `NumberField` over a stored value.

The way there and back loses a degree: 60 °F is stored as 16 °C, which reads as 61 °F. `TemperatureField` keeps the number that was
typed as its draft, and shows it as long as it still stands for the stored value. So the text, minus and plus and what a screen
reader says all go by the same number while the form is open. The web writes the stored 61 into the field once it is left.

### A value from elsewhere

`NumberField` writes its value into the text once. The plain one also does it for another `version`, and the one with minus and plus
gets the same. Two things bring another version:

- A side of a conflict is pressed. The conflict's `version` counts the presses.
- The reader's unit arrives. `useReader()` answers from the phone's region until the account's settings are on the device, so a form can open in the
  wrong unit. The version of the temperature holds the unit.

A new `key` instead makes the row anew. On Android the row is then gone for a moment, the page gets shorter, and a form that is scrolled to
its end jumps by the height of the row. When the card splits for a conflict, `FieldCards` makes its second field anew, as it does in every
form, so a keyboard that is open on the humidity closes then.

### The place on the form

Date, then a card with temperature and humidity, then the notes: the web's order. They use `FieldCards`, so each stands alone once
one has a conflict. Both say "Optional" as every optional field does. The web folds them away under "Conditions". Here they are two rows in sight: a fold needs a tap to
find them, and neither system folds two rows of a form. The web's hint stands below the humidity as the last line of the card.

`AscentScreen` reads `imperial` from `useReader()` and hands it to `AscentFields`, as `BlockScreen` does.

## State changes the reader sees

| Change                            | How it moves                                                                                                      |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Minus and plus                    | The buttons' own press. The number changes at once: it is the text of a system text field, which does not animate |
| A number is typed or cleared      | No motion, as in any text field                                                                                   |
| A conflict arrives                | As for the other fields: the groups slide, the choice fades in                                                    |
| A side of the conflict is pressed | The number changes at once, as the date does                                                                      |
| The unit arrives late             | No motion: a moment after the form opens, and only before the account's settings are read                         |

## Layouts

`FormBody` limits the width and keeps clear of the system's edges. Tablet and landscape
keep one column.

The number row with minus and plus stacks where its longest label ("Luftfeuchtigkeit") and its widest number (100) do not fit beside each other: at large text, on
a small phone, on a closed foldable. Before this it stacked at large text only. On iPhone that rebuilds the row, so its `StepNumber` gives the stepper a new `key`
and writes the form's number into the text again. This holds for every form that uses the row.

## Differences to the web

Shown to the maintainer with the first look. All accepted but the second:

1. Two rows that are always in sight, instead of a folded part named "Conditions".
2. No button that clears a value: the text is deleted. That is a gap of every optional field, and #1867 closes it for all of them. A cross in
   this row was tried and is too much beside minus and plus.
3. In Fahrenheit the typed number stays in the field, and the ascent can read one degree off after the save.
4. The first press on an empty field counts from the middle of the range (plus gives 18 °C, minus 14 °C). On the web either gives 16 °C.
5. Not filled in from the forecast yet (#1542).

## Options checked

Everything is an existing part. SwiftUI's stepper and Compose's icon buttons come with `NumberField`. No package is added.

## Tests

The reads and saves run in Node against `deviceDatabase()`, the conversion as plain functions. Stories show both fields empty,
filled, in Fahrenheit and with conflicts. The rest is checked in the app.

## Risks / Trade-offs

- [#1803 changes the two providers, and brings the way to open a refused ascent] → it merges first. The rebase is a task of its own (3.1), before the check in the
  app. Until then only the tests of `refusedAscent` cover that a refused ascent keeps both values.
- [The form grows by two rows] → they stand below everything that is needed to log an ascent, and the action is in the bar.
