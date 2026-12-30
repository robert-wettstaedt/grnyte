# guidebook/native-place-rows Specification

## Purpose

Shows what a place on the native app's map belongs to and what lies inside it in the same rows as a route's page, so that each
can be told apart and opened.

## Requirements

### Requirement: The parent of a place

A place on the app's map that lies in an area SHALL name that area under the heading "Belongs to", with the word "Area" or "Sector".
It SHALL stand below the distance, the actions and the coordinates of the place, and above the rows of what lies inside it.
A reader of several regions SHALL also see the name of the region. The row SHALL open the area.

#### Scenario: A block in a sector

- **WHEN** a reader of one region opens a block of the sector North
- **THEN** "Belongs to" stands above a row with "North" and "Sector", and a tap opens North

#### Scenario: The order of a place

- **WHEN** a reader opens a block with routes that lies in a sector
- **THEN** the actions come first, then "Belongs to", then the routes, also for a screen reader

#### Scenario: A reader of several regions

- **WHEN** a reader of two regions opens that block
- **THEN** the row also names the region it lies in

#### Scenario: An area at the top

- **WHEN** a reader opens an area that lies in no other
- **THEN** there is no "Belongs to"

### Requirement: The places inside

A place on the app's map SHALL list the areas or blocks inside it, each with its name, and each row SHALL open its place. A row
SHALL show what it is only where the heading does not say it: "Area" or "Sector" below "Areas", nothing below "Blocks".

#### Scenario: Areas and sectors side by side

- **WHEN** an area holds an area and a sector
- **THEN** one row says "Area", the other "Sector"

### Requirement: The routes of a block

A block on the app's map SHALL list its routes with their grade as a badge in the reader's scale and their stars, and
without the word "Route", which the heading says. Each row SHALL open
the route's page, and leaving that page SHALL bring the block back.

#### Scenario: Opening a route

- **WHEN** a reader taps a route of an open block, then goes back
- **THEN** the route's page opens, and afterwards the block is open on the map as before, its list where the reader scrolled it to

#### Scenario: A route without a grade

- **WHEN** a route has no grade
- **THEN** its row has a grey badge with a dash

#### Scenario: Large text

- **WHEN** the system's text is larger than one and a half times its size
- **THEN** the badge and the stars stand below the name, which keeps the width of the row, and past twice its size the text
  grows no further

### Requirement: Rows for a screen reader

Each row of a place and each search result SHALL be one button that says its name and what it is, and for a route how the reader did on it, if they logged it, and its grade and rating in words.

#### Scenario: A graded route

- **WHEN** a screen reader reaches the row of the route Karma, 8A with two stars, which the reader never logged
- **THEN** it says the name, "Route", the grade and the rating, as one button

#### Scenario: A flashed route

- **WHEN** the reader flashed that route
- **THEN** it says "Flashed" between "Route" and the grade

### Requirement: The type of a search result

A search result on the map SHALL show what it is in the same weight and color as where it lies. A route's badge and
stars SHALL stand below its words in large text, as in a block's list.

#### Scenario: A block among the results

- **WHEN** a search finds a block in the sector North
- **THEN** "Block · North" stands below its name, all of it muted

### Requirement: Rows and ground follow the glass

Where iOS draws the sheet of a place as glass, the cards SHALL be a light tint on it, and where iOS draws the sheet solid they SHALL
stand in the color of a card on the ground of a grouped page. Both SHALL change together, while the sheet is pulled, where the system
turns the glass solid.

#### Scenario: Pulled up slowly

- **WHEN** a reader pulls the sheet from half height up and holds it above the height where the glass turns solid
- **THEN** the ground is grey and the cards are white in light mode, before the reader lets go

#### Scenario: Pulled down slowly

- **WHEN** a reader pulls the sheet from full height down and holds it below that height
- **THEN** the sheet is glass and the cards are the tint, before the reader lets go

#### Scenario: Pulled up from its lowest height

- **WHEN** a reader pulls the sheet from its lowest height past that height without letting go
- **THEN** the ground and the cards change as from half height

#### Scenario: Back at full height

- **WHEN** a reader opens a page from the sheet at full height and comes back
- **THEN** the ground is grey and the cards are white from the start

#### Scenario: Search results

- **WHEN** the sheet holds search results, whose rows have no card
- **THEN** the ground stays the system's own at every height

### Requirement: A long list does not delay the opening

The sheet, panel or card of a place SHALL show its name, its actions and the rows in view without waiting for the rows further down. How long that takes SHALL NOT grow with the number of rows, neither at the top nor where a reader goes back to.

#### Scenario: A block with many routes

- **WHEN** a reader opens a block with 41 routes, and then one with a single route
- **THEN** the first rows of both show about equally fast

#### Scenario: Back from a route

- **WHEN** a reader scrolls down a long list, opens a route and goes back
- **THEN** the first frame that shows the name also shows the same rows at the same place, not the top of the list or an empty card

#### Scenario: Scrolling down

- **WHEN** a reader scrolls such a list to its end
- **THEN** every row is there, in its order, and the last one ends the card with rounded corners

### Requirement: Rows that are built late look the same

A row that is built only once the reader scrolls near it SHALL NOT fade or slide in for that reason, and a photo seen before SHALL be there at once.

#### Scenario: Names of one and of two lines

- **WHEN** a reader scrolls through a list whose rows differ in height
- **THEN** the rows do not slide or jump while others are built

#### Scenario: Back to the top

- **WHEN** a reader scrolls to the end of a list whose photos have loaded, and back to its top
- **THEN** the first rows show their photos without a fade

### Requirement: Rows that come and go

While a place is open, a row that is added SHALL fade in, one that is removed SHALL fade out, and the others SHALL slide to their new places. With reduced motion all of this SHALL happen at once.
Opening another place SHALL NOT animate single rows.

#### Scenario: A route arrives while its block is open

- **WHEN** a sync brings a new route into the open block
- **THEN** its row fades in at its place while the rows below it slide down

#### Scenario: A route arrives further up

- **WHEN** a route arrives or goes above the rows in view
- **THEN** those rows slide by its height once, and do not jump afterwards

#### Scenario: A row that arrived is scrolled to again

- **WHEN** a route has arrived and its row is scrolled out of reach and back, or was out of reach when it arrived
- **THEN** the row is there without a fade

#### Scenario: From one block to another

- **WHEN** a reader opens another block while one is open
- **THEN** its rows are there with the page, and none of the first block's rows stays behind

### Requirement: A long list for a screen reader

A screen reader SHALL reach every row of a place in its order, also those that are not built yet.

#### Scenario: Moving on past the visible rows

- **WHEN** a TalkBack user moves on from the last visible row
- **THEN** the list scrolls and the next row is read

### Requirement: A route without a grade shows a dash

Wherever the app shows a route's grade as a badge, a route without one SHALL show the badge in the grey of no grade, with a
dash. A screen reader SHALL say "No grade" for it. While the grades are still on their way there SHALL be neither a dash
nor these words.

#### Scenario: A route without a grade in the feed

- **WHEN** an entry of the feed names a route without a grade
- **THEN** a grey badge with a dash stands at the end of its row

#### Scenario: An area in the feed

- **WHEN** an entry of the feed names an area or a block
- **THEN** its row has no badge

#### Scenario: Cold start

- **WHEN** the app opens on a list of routes and the grades have not been read yet
- **THEN** no dash shows, and the badges appear together once they are read

### Requirement: How the reader did on a route

The row of a route SHALL show an icon before its grade for how the signed-in person did on it: in the list of a block, among the
results of the search and in the list of a topo. It SHALL be the best result: a repeat before a flash, a flash before a
redpoint, a redpoint before an attempt. Without an ascent of the reader there SHALL be neither an icon nor a gap in its stead.
A row under "Referenced by" SHALL NOT show it.

#### Scenario: A flash and a later attempt

- **WHEN** the reader flashed a route and logged an attempt on it later
- **THEN** its row shows the icon of a flash in all three lists

#### Scenario: Only someone else climbed it

- **WHEN** another climber logged a route and the reader did not
- **THEN** its row has no icon, and the grade stands where it stands in the other rows

#### Scenario: Large text

- **WHEN** the system's text is larger than one and a half times its size
- **THEN** the icon stands before the grade below the row's words in a block's list and among search results, and before the
  grade at the end of the row on a topo

### Requirement: The icon follows the reader's logbook

The icon SHALL change as soon as an ascent is stored on the device, with or without a connection. It SHALL fade in, fade out or
fade over to the new one while the grade's badge stays where it is at the end of the row. An icon that is there when its row is built, or that leaves with its row, SHALL NOT fade.

#### Scenario: Logged offline

- **WHEN** the reader logs a flash without a connection and goes back to the list
- **THEN** the route's row shows the icon of a flash, before anything is uploaded

#### Scenario: The only ascent is deleted

- **WHEN** the reader deletes their only ascent of a route
- **THEN** its row has no icon

#### Scenario: Scrolling

- **WHEN** a reader scrolls through a long list
- **THEN** no icon fades in for being scrolled to
