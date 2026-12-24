# Proposal

## Why

The native app's forms (#1269) have a line of text and a choice between two short options (#1488). The editor screens
(#1319) also need numbers, dates, choices, ratings and on/off. #1499 settled how they look; this change builds them.

## What Changes

- Six fields under `apps/native/src/forms/fields/`, each with label, "Optional", hint and error as `TextField` has them:
  - `NumberField`: a typed number, with minus and plus where the form gives a step.
  - `MenuField`: one of a list.
  - `GradeField`: the web app's colored chip, which opens a menu, with minus and plus.
  - `DateField`: a day.
  - `RatingField`: one to three stars, or none.
  - `ToggleField`: on or off.
- The check behind a field takes a value of any type, so that the "required" check and a server's refusal reach every
  field.
- One new message, `form_choose`, the text of an empty choice.
- The map filter's menu takes its options from the same module as `MenuField`; it looks and works as before.
- Android's cross and back arrow in the top bar stand on a round ground: in forms, the sheets over the map, the sign-in
  and the pages of the tabs. A form's Save is a filled button.
- The temporary sample form shows every field.

It starts from `native-sign-in-pages` (#1488), which sorted the same folders first.

Nothing here is client-breaking: no route, server call, mutator or synced table changes.

## Differences from the web app

On purpose:

- The first press of minus or plus on an empty number counts from the middle of its range. On the web it lands on the
  middle.
- A number is cleared by deleting its text, not by a Clear button.
- Android: holding minus or plus does not repeat. The system's button has no such event.
- The date has no "Today" and "Yesterday" buttons: it starts on today, and both systems' calendars mark today.
- The grade's minus and plus stand together at the right of the chip, as in the number field, not on both sides of it.
- An empty grade says "Choose", as every empty choice does, not "Add a grade". "No grade" is in the menu only where the
  grade is optional.
- The ascent type is a menu, not four cards with symbols (#1499).
- Without a rating the last line says only "Optional", not the web's hint for that case.
- Android shows on/off as a checkbox, which Material asks for where people have to save. The web has a switch.
- A field that cannot take the focus is named in a dialog when the server refuses it.

## Non-goals

- Markdown text, tags, first ascensionists, map position and photos: they stand alone below their own label (#1499).
- A time of day and a date range: no form of the web app has one.
- The real forms, and turning their values into what the server stores (#1319).
- What happens to an open form when the language changes (#1510).
