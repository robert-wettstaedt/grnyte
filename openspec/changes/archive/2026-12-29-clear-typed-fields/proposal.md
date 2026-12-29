# Proposal

## Why

An optional name, year, description or note can only be emptied by deleting its text, and tags and first ascensionists only one by one (#1873). For a long text that means holding the delete key or selecting everything. The fields with a sheet get their "Clear" in #1867, and the rest should not stay behind.

## What Changes

- An optional field with one line of text (a route's or a block's name, a route's year) shows a cross at its end while it is typed in and has text. One press empties it, and the keyboard stays.
- The pages for a description, notes, tags and first ascensionists show "Clear" in their top bar, right before the checkmark, while there is something to clear. One press empties the page without a question. The form gets the empty value on the checkmark, and any other way out keeps the old one.
- In a conflict an empty version of a description, a name or a year reads "None". Clearing counts as an edit of the person's own.
- A screen reader hears what was cleared.
- On Android in large text these pages show their title below the bar, so that "Clear" does not cut it.

## Capabilities

### Modified Capabilities

- `interface/native-forms`: how a typed field and a field with its own page are emptied, and the title of such a page in large text.

## Non-goals

- Grade, rating, numbers with minus and plus, and dates: #1867.
- Required fields such as an area's name, the web app, and clearing several fields together.
- A conflict choice for tags and first ascensionists. A save sends what was added and removed there, so two people's changes join.

## Impact

`apps/native/src/forms/` (`actions`, `fields/page`, `fields/text`), `route/form/steps/`, `ui/a11y/`, and two message files. `common_clear` stays as it is: in German it says "Zurücksetzen". No table, mutator, route or remote function changes, so nothing breaks for an open tab or an older build. #1867 changes other fields of the same forms and adds the same two texts, so whichever merges second is rebased.
