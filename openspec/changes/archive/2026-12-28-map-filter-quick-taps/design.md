# Design

## Context

- `DraftProvider` (`apps/native/src/map/explore/filter/draft.tsx`) holds the filter while its sheet is open, in two
  states: `range`, the grade range, and `rest`, everything else. They are apart so that a moving thumb does not read the
  routes again.
- The range already has `latestRange()`, which reads a ref that `setRange` writes at once. "Apply" uses it.
- `rest` has no such thing. `setRest` takes a finished draft, and every caller builds it from the `rest` it was rendered
  with: `app/map-filter/tags.tsx`, `ClimberList` and the rows of `FilterForm`.
- `useTags` (`apps/native/src/forms/fields/tags/`) hands its `onChange` a change instead of a list. This follows it.

## Checked before building

| Option                                         | What it does                                                                    | Here                                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| React's setter with an updater function        | Changes that come before a render build on each other                           | Its shape is taken, so a page can pass a change                                                 |
| The ref the provider already has for the range | A handler of an old render reads the latest value, also in "Apply"              | Taken for the whole draft                                                                       |
| `usePress` (`src/forms/actions/`)              | Lets a press wait for the next render, for a form whose values live in the page | Not needed: the ref answers at once, and the sheet can start to close before the render is done |
| `useReducer`                                   | The same as the updater, with actions                                           | Not taken: `edit.ts` already holds the changes as functions, and "Apply" would still need a ref |

## Decisions

- **`setRest` takes `(draft) => draft`**, not a draft as well: the type then refuses a caller that hands over a finished
  one.
- **One ref holds the latest whole draft**, the range included. `latest()` replaces `latestRange()`, and "Apply" is
  `apply(latest())`. The states stay two: `rest` must stay the same object while only the range moves.
- **`onChange` of `FilterForm` and `ClimberList` takes the same change.** `edit.ts` stays as it is.

## State changes the reader sees

None are new. A tap is drawn as before; what was lost before is now drawn too.

## Risks / Trade-offs

- [A switch row on Android sends the opposite of what was drawn] Two quick taps on the same row leave it changed once,
  not back as it was. No other choice is lost, so this stays as it is.
- ["Reset" stays disabled until the first choice is drawn] A tap on it before that does nothing, as before.
