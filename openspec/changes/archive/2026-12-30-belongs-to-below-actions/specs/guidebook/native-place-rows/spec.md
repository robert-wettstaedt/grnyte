## MODIFIED Requirements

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
