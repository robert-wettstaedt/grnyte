# topo/native-viewer Specification

## Purpose

TBD - created by archiving change native-topo-viewer. Update Purpose after archive.

## Requirements

### Requirement: The app draws a topo as the web app does

The app's topo page SHALL draw the topo's photo with every route line of the shared path model over it: the line in its
grade's colour, the bracket across several start holds, a ring on each start hold, the end marker for a top or a top out,
and the route's number below its start. Lines SHALL be numbered left to right as in the web app. A line of a deleted route
SHALL NOT be drawn. When the photo cannot be loaded the lines SHALL still be drawn.

#### Scenario: Same topo in both apps

- **WHEN** the same topo is open in the web app and in the app
- **THEN** every line, hold, end marker and number SHALL lie at the same place on the photo, at rest and zoomed in

#### Scenario: The photo is not on the device

- **WHEN** the page opens offline and the photo was never loaded
- **THEN** the lines SHALL be drawn on an empty frame of the photo's shape

### Requirement: A line can be marked

A tap on a line, its number or its row in the list SHALL mark that line and dim the others, and a second tap SHALL take
the mark away. A tap on a start hold that several lines share SHALL step through those lines and then clear the mark. The
row of the marked line SHALL be scrolled into view and SHALL tell a screen reader that it is selected.

#### Scenario: Tap on a line

- **WHEN** the reader taps a line while none is marked
- **THEN** that line SHALL keep its strength, the others SHALL be dimmed, and its row SHALL be marked

#### Scenario: Arriving from a route

- **WHEN** the page opens with a route named in its link
- **THEN** that route's line SHALL be marked

### Requirement: The list makes room for the photo

In a narrow upright window the routes of the photo SHALL stand in a sheet with four heights that never lies over the
photo at fit: the photo SHALL be shown whole in the room above the sheet, SHALL follow the sheet while it is dragged,
and SHALL stay zoomable there. The sheet SHALL be movable without a drag, by its handle. In a wide or low window the
list SHALL stand in a panel on the leading side, unless the photo shows larger above a sheet.

#### Scenario: Beside the panel

- **WHEN** the list stands in a panel
- **THEN** the photo SHALL stand beside it and below the header

#### Scenario: The sheet at its full height

- **WHEN** the sheet is at its full height
- **THEN** the photo SHALL not show under it

#### Scenario: Dragging the sheet

- **WHEN** the reader drags the sheet up from its lowest height
- **THEN** the photo SHALL shrink and move up with the finger, and no part of it SHALL be under the sheet

#### Scenario: A landscape photo on an upright tablet

- **WHEN** a panel would stand in the window, the window is high enough for a sheet, and the photo shows larger above
  a sheet than beside the panel
- **THEN** the list SHALL stand in the sheet

#### Scenario: Enlarged

- **WHEN** the reader enlarges the photo
- **THEN** it SHALL show through behind the page's header and the sheet, and SHALL be movable until each of its edges
  stands clear of both

#### Scenario: Screen reader

- **WHEN** a screen reader user activates the handle
- **THEN** the sheet SHALL move to its next height

### Requirement: The marked route has its buttons

The row of the marked route SHALL show two buttons: one that shows the topo's block on the map, and one that leads to the
route's page. No other row SHALL show them. The open row SHALL be scrolled into view as a whole, or to its top where it is
taller than the list. A screen reader SHALL reach each button after its row, as a control of its own.

#### Scenario: Show on map

- **WHEN** the reader marks a route and activates "Show on map"
- **THEN** the topo SHALL close and its block SHALL be open on the map

#### Scenario: The last row

- **WHEN** a route at the end of the visible list is marked
- **THEN** the list SHALL scroll until its row and the buttons are in view

#### Scenario: The mark goes

- **WHEN** the mark is taken away or moves to another route
- **THEN** the row SHALL close, and the buttons SHALL no longer be reachable

### Requirement: A step to another topo shows which way it went

A step to the previous or next topo SHALL move the photo and the list the way the step goes: up for the next one, down for the previous.
The bars and the sheet SHALL stay in place. With reduced motion the two SHALL only fade.

#### Scenario: Next topo

- **WHEN** the reader goes to the next topo
- **THEN** the old photo and list SHALL fade out upwards and the new ones SHALL come in from below

#### Scenario: The window is turned

- **WHEN** the window is turned while a topo shows
- **THEN** the photo and the list SHALL take their new places without that motion

### Requirement: A route's row on a topo for a screen reader

The row of a route on a topo SHALL be one button that says the number of its line, its name, how the reader did on it, if they
logged it, and its grade in words, in this order.

#### Scenario: A flashed route

- **WHEN** a screen reader reaches the row of line 2, Karma, 8A, which the reader flashed
- **THEN** it says "2. Karma, Flashed, 8A"

#### Scenario: A route the reader never logged

- **WHEN** the reader has no ascent of that route
- **THEN** it says "2. Karma, 8A"
