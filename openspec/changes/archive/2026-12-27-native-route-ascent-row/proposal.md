# Native route ascent row

## Why

The row of a route's ascent list opens in place, but its note is cut at once while it closes, and its photos are gone for
some frames while it opens (#1595). Nothing says that it opens either. The feed's climb (#1575) has solved both in
`OpeningRow`, a row made for any list.

## What Changes

- `AscentRow` is built from `OpeningRow`. Its note and photos move with the row, and an arrow after the date says that it
  opens and turns with it.
- A row with nothing more to show no longer opens. Before, a tap on it did nothing one could see. It has no arrow.
- `OpeningRow` learns two things the route's row needs: the ground of a row a link led to, and a single line that shares
  its middle with the picture beside it.

The shape of `AscentRow` for its callers stays the same.

## Guidelines

| State change                    | How it moves                                                  |
| ------------------------------- | ------------------------------------------------------------- |
| The row opens and closes        | the spring all rows share, 0.4 s; at once with reduced motion |
| The arrow turns                 | the same spring; at once with reduced motion                  |
| The note gets longer or shorter | revealed by the row's edge; the rest fades out on closing     |
| The photos grow and move        | the same spring                                               |
| Conditions and buttons appear   | fade; they come and go with the open row                      |

No system or Expo UI component opens a row in place like this: SwiftUI's `DisclosureGroup` hides all its content while it is
closed, and here the closed row shows two lines of the note and small photos. Material has none. The row was chosen by the
owner for both lists.

Two sizes change, so that both lists match: the picture of a row with a grade and no note stands at the top, 4 higher than
before, and photos have 4 more below them.

## Non-goals

- Any other change to the look of the open row, which photos a closed row shows, opening a photo from its thumbnail (#1489).
- The feed's climb.
