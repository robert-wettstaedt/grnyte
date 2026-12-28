# guidebook/native-place-rows Specification

## Purpose

Shows what a place on the native app's map belongs to and what lies inside it in the same rows as a route's page, so that each
can be told apart and opened.

## Requirements

### Requirement: The parent of a place

A place on the app's map that lies in an area SHALL name that area under the heading "Belongs to", with the word "Area" or "Sector".
A reader of several regions SHALL also see the name of the region. The row SHALL open the area.

#### Scenario: A block in a sector

- **WHEN** a reader of one region opens a block of the sector North
- **THEN** "Belongs to" stands above a row with "North" and "Sector", and a tap opens North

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
- **THEN** its row has no badge

#### Scenario: Large text

- **WHEN** the system's text is larger than one and a half times its size
- **THEN** the badge and the stars stand below the name, which keeps the width of the row, and past twice its size the text
  grows no further

### Requirement: Rows for a screen reader

Each row SHALL be one button that says its name and what it is, and for a route its grade and rating in words.

#### Scenario: A graded route

- **WHEN** a screen reader reaches the row of the route Karma, 8A with two stars
- **THEN** it says the name, "Route", the grade and the rating, as one button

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
