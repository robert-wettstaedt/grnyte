# map/native-controls Specification

## Purpose

Decides which controls the native app draws on its map, where they sit, when they leave, and how they are reached
without touch gestures.

## Requirements

### Requirement: The map is the Explore tab's page

The Explore tab SHALL open on the map, with no title over it and no back button. A link to a place on the map SHALL
open the Explore tab with that place open.

#### Scenario: Opening the tab

- **WHEN** the reader opens the Explore tab
- **THEN** the map SHALL be shown with its search row, and the tab bar SHALL stay visible

#### Scenario: The same link twice

- **WHEN** the reader opens a link to a block, closes the block and opens the same link again
- **THEN** the block SHALL open again

#### Scenario: A second link

- **WHEN** a block is open and the reader opens a link to another
- **THEN** the other block SHALL open and the same map SHALL move to it

### Requirement: Search and filter share one row

While no place is open, the map SHALL show a search field and one filter button in a single row at the top, with the
platform's own controls. The field SHALL be visible without a tap. Typing SHALL narrow the map while the field has the
focus. The filter button SHALL open the filter sheet, and SHALL show, and tell assistive technology, whether a filter
is on. On iOS the system's own button to leave the search MAY take the filter button's place while a search is active.

#### Scenario: Typing narrows at once

- **WHEN** the reader types the name of one area
- **THEN** the map SHALL draw only what matches while the keyboard is still open

#### Scenario: A filter is on

- **WHEN** the reader applies a filter and the sheet closes
- **THEN** the filter button SHALL look different from one with no filter, and a screen reader SHALL hear that a filter
  is on

#### Scenario: A filter and a search on iOS

- **WHEN** a filter is on and the reader searches, then clears the search
- **THEN** the map SHALL stay narrowed by the filter throughout, and the filter button SHALL be back and marked

### Requirement: Markers fade when the map narrows

When a search or a filter changes what the map draws, a marker that comes or goes SHALL fade in or out, and one whose
number changes SHALL fade from the old number to the new. A marker that stays as it is SHALL NOT blink. An area's
outline SHALL NOT show before the marker that belongs over it.

#### Scenario: Searching for one area

- **WHEN** the reader types the name of one area
- **THEN** the other markers SHALL fade out, and that area's marker SHALL stay in full view throughout

#### Scenario: A filter changes a count

- **WHEN** the reader applies a filter that leaves 3 of an area's 15 routes
- **THEN** its marker SHALL fade from 15 to 3 in place

#### Scenario: Clearing the search field

- **WHEN** the reader clears the text with the button in the field
- **THEN** the map SHALL draw everything again, as it does after deleting the text with the keyboard

### Requirement: The row leaves for an open place unless something narrows the map

When a place opens and neither search text nor a filter is active, the row SHALL slide out of view. It SHALL stay while
either is active, the field has the focus, or the native app's search list is open, and SHALL slide back when the place
closes. With reduced motion on, it SHALL come and go without sliding. Opening a place SHALL close the keyboard and keep the
search text.

#### Scenario: Nothing narrows the map

- **WHEN** the reader taps a block with no search text and no filter
- **THEN** the row SHALL slide away, and it SHALL slide back when the block is closed

#### Scenario: A search is active

- **WHEN** the reader taps a block while the search text is "Egg"
- **THEN** the keyboard SHALL close, and the row SHALL stay and still show "Egg"

#### Scenario: Clearing while a place is open

- **WHEN** a place is open, no filter is on, and the reader clears the search text
- **THEN** the row SHALL stay while the field has the focus or the search list is open, and slide away once neither
  holds, and the place SHALL stay open

### Requirement: The map has no zoom buttons, and zoom needs no pinch

The map SHALL show no zoom buttons. It SHALL zoom with a double tap, and SHALL offer zooming in and out to assistive
technology as actions of the map. Zooming that way SHALL keep the map's centre and SHALL NOT transfer ownership of the
camera (`map/camera-ownership`).

#### Scenario: Zooming with a screen reader

- **WHEN** a reader using VoiceOver or TalkBack focuses the map and runs its zoom in action
- **THEN** the map SHALL zoom in around its centre

### Requirement: Layers sit at the bottom right

The layers button SHALL sit at the bottom right, above the tab bar, and above the place sheet while one is open. It
SHALL NOT cover the map's credit.

#### Scenario: A place is open

- **WHEN** a place's sheet is open at its lowest height
- **THEN** the layers button SHALL be fully visible above it and SHALL open the layers sheet

### Requirement: The sheets hold the platform's form controls

The filter and layers sheets SHALL use the platform's switches or checkboxes, pickers and list rows. A layer SHALL switch at once.
The grade range SHALL keep its two handles and its bars.

#### Scenario: Hiding a layer

- **WHEN** the reader turns a layer's switch off
- **THEN** the map above the sheet SHALL stop drawing that layer while the sheet is still open

### Requirement: Tags and first ascensionists open lists of their own

Tags and first ascensionists SHALL each open a list inside the filter sheet, where a row shows whether it is chosen.
Going back SHALL keep what was chosen. A long list of first ascensionists SHALL be searchable.

#### Scenario: Choosing a tag

- **WHEN** the reader opens Tags in the filter sheet, chooses one and goes back
- **THEN** the Tags row SHALL say that one is chosen, and the map SHALL change only when the reader applies

### Requirement: A filter counts only once applied

Closing the filter sheet in any way but Apply or Reset SHALL leave the filter as it was.

#### Scenario: Leaving without applying

- **WHEN** the reader changes the rating and presses Close or swipes the sheet down
- **THEN** the filter SHALL be unchanged, and the sheet SHALL show the old rating when opened again

#### Scenario: Reset

- **WHEN** a filter is on and the reader presses Reset
- **THEN** the filter SHALL be off and the sheet SHALL close

### Requirement: The filter sheet answers each choice before it is applied

The filter sheet SHALL state how many routes the current choices leave, and SHALL update that number with every choice,
while the map keeps the applied filter. While what the current
choices need is still on its way to the device, it SHALL state no number. Bars of grades outside the chosen range SHALL stay visible. A handle of the grade
range SHALL stay under the finger that drags it and SHALL come to rest on a grade.

#### Scenario: Narrowing the grades

- **WHEN** the reader drags the upper handle down to 6A
- **THEN** the sheet SHALL state the number of routes up to 6A, and the map behind it SHALL be unchanged

#### Scenario: Routes not on the device yet

- **WHEN** the map's blocks have arrived but its routes have not, and the reader chooses a tag
- **THEN** the sheet SHALL show no number of routes, and SHALL show it once the routes have arrived

#### Scenario: No choice needs the routes

- **WHEN** the map's blocks have arrived but its routes have not, and the reader chooses only a grade range
- **THEN** the sheet SHALL state the number of routes

#### Scenario: Opening the sheet again

- **WHEN** a grade range is applied and the reader opens the filter again
- **THEN** the bars of the grades outside the range SHALL still be there

### Requirement: A search field created during a search shows the searched text

Whenever the search field is created while a search text is active, the field SHALL show that text, so that the field,
its clear button and what the map and the list show agree.

#### Scenario: The app's language changes during a search

- **WHEN** the reader has typed "Egg", changes the app's language in the system settings and returns to the app
- **THEN** the field SHALL show "Egg", and the list SHALL show the results for "Egg"
