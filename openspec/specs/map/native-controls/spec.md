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

When a search or a filter changes what the map draws, a marker in view that comes or goes SHALL fade in or out, and one
whose number changes SHALL fade from the old number to the new. A marker that stays as it is SHALL NOT blink. An area's
outline in view SHALL NOT show before the marker that belongs over it.

The change in view SHALL NOT wait for markers out of view. Those MAY change without a fade, and one with a new picture
MAY get it after those in view have changed. While the map itself moves to another place, every marker SHALL count as in view. What
is in view is decided when the map is given the new markers.

A marker or outline out of view, and the name that goes with that marker, MAY be missing for a short time right after a
change, also when the reader or the map itself then moves to it, and the outline MAY show there before its marker. Both
SHALL then show without another action, and the map SHALL NOT show them there as they were before the change.

#### Scenario: Searching for one area

- **WHEN** the reader types the name of one area
- **THEN** the other markers in view SHALL fade out, and that area's marker SHALL stay in full view throughout

#### Scenario: A filter changes a count

- **WHEN** the reader applies a filter that leaves 3 of an area's 15 routes
- **THEN** its marker SHALL fade from 15 to 3 in place

#### Scenario: Clearing the search field

- **WHEN** the reader clears the text with the button in the field
- **THEN** the map SHALL draw everything again, as it does after deleting the text with the keyboard

#### Scenario: A filter in a large region

- **WHEN** the reader has zoomed in on a few areas of a region with hundreds and applies a filter
- **THEN** the markers in view SHALL change before the map has the new pictures of all the others

#### Scenario: Moving the map right after a filter

- **WHEN** the reader applies a filter and then moves the map to an area that was out of view
- **THEN** its marker SHALL show the filtered count once its picture is there, without another action

#### Scenario: Zooming out right after a filter

- **WHEN** the reader applies a filter and zooms out as soon as the markers have changed
- **THEN** the places around the former view SHALL appear within about a second, each as the filter leaves it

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

Closing the filter sheet in any way but Apply or Reset SHALL leave the filter as it was. The filter sheet and the filter
button SHALL show the filter last applied or reset, also while the map still draws the one before.

#### Scenario: Leaving without applying

- **WHEN** the reader changes the rating and presses Close or swipes the sheet down
- **THEN** the filter SHALL be unchanged, and the sheet SHALL show the old rating when opened again

#### Scenario: Reset

- **WHEN** a filter is on and the reader presses Reset
- **THEN** the filter SHALL be off and the sheet SHALL close

#### Scenario: Opening the sheet while the map is still busy

- **WHEN** the reader applies a filter and opens the sheet again before the map has followed
- **THEN** the sheet SHALL show the filter just applied, and the filter button SHALL be marked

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

### Requirement: The location button sits with the layers button

The map SHALL show a location button at the bottom right, in one group with the layers button, with the location
button nearest the bottom edge. Where the window is too low for the two above each other, they SHALL stand side by
side. Neither SHALL cover the map's credit. The button SHALL look different while the map follows the reader, and SHALL
tell assistive technology so.

#### Scenario: Following

- **WHEN** the reader presses the location button and a position arrives
- **THEN** the map SHALL move to the position, and the button SHALL show its active look until the reader moves the map

#### Scenario: A low window with a place open

- **WHEN** a phone is held sideways and a place is open
- **THEN** both buttons SHALL be fully visible and take taps

### Requirement: The map asks for the location only on a press

The map SHALL NOT ask for the location permission when it opens. A press on the location button SHALL ask while the
system still asks. Where the system no longer asks, the press SHALL offer the app's page in the system settings.
A press with location switched off for the whole device SHALL say so. The button SHALL show its active look only once
the location is allowed.

#### Scenario: First press

- **WHEN** the reader presses the location button and the permission was never asked
- **THEN** the system's permission prompt SHALL show

#### Scenario: Opening the map with the permission granted

- **WHEN** the reader opens the map and the permission is granted
- **THEN** the position SHALL show, the map SHALL NOT move to it, and no prompt SHALL show

#### Scenario: Refused for good

- **WHEN** the reader presses the location button and the system no longer asks
- **THEN** a dialog SHALL say that location access is off and offer to open the settings

### Requirement: The reader's position shows with its uncertainty and direction

While the map is in view and a position is known, the map SHALL draw it above every marker: a dot, a circle with the
radius of the fix's uncertainty, and a cone toward where the top of the screen points, from the compass. The cone SHALL
point the same way in every screen orientation. With an approximate location the map SHALL draw the circle only, and following SHALL keep the whole circle in view. The
app SHALL NOT read the location while it is in the background. A tap
on a place under the position SHALL open the place. While the map follows the reader beside an open place, the position
SHALL stand in the part of the map the place leaves free. The app SHALL stop reading the location while the map is not
in view, a full page over it included.

#### Scenario: Turning on the spot

- **WHEN** the reader turns with the phone in hand
- **THEN** the cone SHALL turn with them and the dot SHALL stay

#### Scenario: An old position

- **WHEN** an Android phone has reported no exact position for twenty seconds while the map shows one
- **THEN** the map SHALL draw the dot and the circle grey and no cone, until the next position

#### Scenario: Approximate location

- **WHEN** the reader granted only an approximate location
- **THEN** the map SHALL show a circle of that uncertainty and no dot or cone

#### Scenario: A phone without Google Play services

- **WHEN** the phone has no Google Play services
- **THEN** the position and the cone SHALL show as on any other phone

### Requirement: A search of the first ascensionists without a match says so

When no first ascensionist's name contains the searched text, the page SHALL show a notice (`interface/content-notices`) in
place of the list that names the text. A screen reader SHALL speak it once the typing has rested.

#### Scenario: Nobody of that name

- **WHEN** a reader searches the first ascensionists for "xyz" and nobody's name contains it
- **THEN** the page SHALL read "No results for “xyz”" with a hint, and emptying the field SHALL show the list again

### Requirement: The map's credit stays in full view in large text

The base map's credit SHALL stop growing with the system's text size at twice its default size, on every map.

#### Scenario: A phone on its side with results open

- **WHEN** a person with the system's largest text size turns the phone on its side while the sheet with the results is open
- **THEN** the whole credit SHALL be in view beside the sheet

### Requirement: The search list ends with the system's search

When the system ends the search of the map and leaves its field empty, the native app SHALL close the search list and show
the tab bar again, also where iOS 27 does not report the X beside the field. While the search list covers the map, a visible control SHALL lead out of it.

#### Scenario: The X with an empty field

- **WHEN** the reader opens the search on an iPhone, types nothing and taps the X beside the field
- **THEN** the search list SHALL close, and the map and the tab bar SHALL be shown

#### Scenario: The X after a drag

- **WHEN** the reader drags the search list, which closes the keyboard
- **THEN** the X SHALL stay, and one tap on it SHALL end the search

### Requirement: The map says that it is being narrowed

From the moment a filter is applied or reset until the map draws what it leaves, the map screen SHALL show that it is
loading. While a sent search or changed places are still being drawn, it SHALL show the same, unless the answer is there
sooner than the pill's delay. It SHALL NOT show this for the map behind a result list that covers it.

#### Scenario: A filter on a large region

- **WHEN** the reader applies or resets a filter and the map takes seconds to follow
- **THEN** the pill SHALL say "Loading…" before the map starts to work, and SHALL leave once the new markers are drawn

#### Scenario: The markers are switched off

- **WHEN** the markers are hidden in the layers sheet and the reader applies a filter
- **THEN** the pill SHALL NOT stay on the screen
