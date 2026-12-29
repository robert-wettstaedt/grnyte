# Proposal

## Why

Each optional field of the native forms is emptied another way, and most of the ways are hidden (#1867). Temperature and humidity can only be emptied with the keyboard, which almost nobody opens there because of minus and plus.

## What Changes

- The row of a grade, a rating, a number with minus and plus, and an optional date shows only its value, or "Add" while it is empty.
- A tap opens a sheet with the field's control. An optional field that has a value also gets "Clear" there, which empties it and closes the sheet.
- A grade and a number stand between minus and plus. The grade still opens a menu for one far away, and a number can still be typed.
- The first press on an empty grade gives the grade the ascent form shows for the route, and else the middle one.
- While a field has a conflict, an empty version reads "None". The choice between both versions stays below the row.
- Android's minus and plus switch off at the lowest and the highest value, as on iPhone.
- "Clear" of a form field is "Leeren" in German.

## Capabilities

### Modified Capabilities

- `interface/native-forms`: how an optional field is filled and emptied.

## Non-goals

- The web app and new fields. The required date of an ascent keeps the system's own calendar.
- Text, the typed year, description, notes, tags and first ascensionists: #1873.
- Android's keyboard that closes on a press of minus or plus.

## Impact

`apps/native/src/forms/fields/` (`grade`, `number`, and `tapped` with the new folders `sheet`, `rating` and `date`), `ascents/form/`, `route/form/`, two message files. No table, mutator, route or remote function changes, so nothing breaks for an open tab or an older build. It builds on #1857, which merges first.
