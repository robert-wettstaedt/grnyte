# The app's action row and more menu

## Why

Every place and route screen of the app shows the same row of actions, and a menu at its end with what the
person's role allows. The screens are later issues; the row and the menu are parts they all share.

## What changes

- `apps/native/src/actions/rules/entries.ts` says which actions a screen's row holds and which entries its menu holds
  for a role. It asks the shared rules of `@grnyte/shared/entities/**/permissions` and adds none of its own.
- `ActionRow`: from the leading edge, one labelled main button, Directions, or Favorite where there is no
  destination. After it Show on map, Favorite with its count, and Share as small round buttons without a label. Each
  is only as wide as what it shows, and the row wraps when the width or large text asks for it. The tiles are native
  buttons through Expo UI, in each platform's own sizes and colours, and the menu's button is one of the round ones.
- Favorite fills at once and changes back only if the save is refused. Setting one gives a light vibration. The change
  moves as the platform's own does: on Android Material's toggle button takes its corners from round to square and
  pulls them in while pressed, on iOS the outlined symbol is replaced by the filled one. With animations switched
  off it changes at once.
- `MoreMenu`: the platform's own menu (iOS pull-down menu, Android dropdown menu) through Expo UI, as
  the row's last tile. Delete and Report stand apart in a group of their own. It is not drawn when the role has no
  entry.

The plan is `add-native-app`, design decision 27, reviewed there, with the requirement "Actions sit in four fixed
places". This change adds no requirement of its own, so it carries no spec. It touches no URL and no endpoint.

## Differences from the PWA

On purpose, by decision 27:

- Adding an area, a block or a route is the sibling pill's primary action and not in the menu. Adding parking
  stays in the menu.
- The row has no "add" tile, for the same reason.
- The menu has no title and no "Manage" or "Add" headings: it opens at its button.

On purpose, decided for this change:

- Favorite has no spinner. The PWA shows one while the favorites load; here the tile is dimmed instead.
- Setting a favorite gives a light vibration.
- Decision 27 starts the row with Show on map and gives only parking a wide button. Here Directions leads every row
  as the one labelled button, or else Favorite, and the others are icons with a spoken name. The look was chosen
  from three sketches.

Until a later change:

- The PWA dims Share, Report, Add parking and Edit topos on a row that is not uploaded yet. The app cannot create
  an area, a block or a route before the editor screens (#1319), so there is no such row to dim for.
- The PWA says "Reported" once the person has an open report. That comes with the report form (#1318).

## Non-goals

The screens, the pill (#1324), what an entry opens (the caller passes it; "not built yet" is #1326), and the
join of a synced membership with its role's permissions, which the first screen brings (#1329).
