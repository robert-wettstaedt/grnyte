# Native topo thumbnail

## ADDED Requirements

### Requirement: The topo that stands for a row

This holds for the rows in the sheets of areas, sectors and blocks, and for "Belongs to" and "Referenced by" on a route's page. For a block's row the app SHALL give the block's first topo that has a photo, in the order of its topos. For a route's row it SHALL give the
topo that the route's page shows, the one whose line of that route has the most points, together with that line. For an area or a sector it SHALL give none. The
topos SHALL be read together with the rows, not one row at a time.

#### Scenario: A block whose first topo has no photo

- **WHEN** the first topo of a block has no file, or a file without a path
- **THEN** the row SHALL get the next topo that has a photo

#### Scenario: A route on several topos

- **WHEN** a route is drawn on several topos of its block
- **THEN** its row SHALL get the one whose line has the most points, and of equals the first

#### Scenario: A route that is not drawn

- **WHEN** a route has no line, or only lines that cannot be read
- **THEN** its row SHALL get no topo, even if its block has photos

#### Scenario: A deleted route

- **WHEN** a route is deleted while its line is still on the device
- **THEN** no row SHALL get that line
