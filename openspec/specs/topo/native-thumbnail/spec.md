# topo/native-thumbnail Specification

## Purpose

How the app shows a topo as the small picture at the start of a row.

## Requirements

### Requirement: A thumbnail shows the line it is about

The app SHALL show a topo in a row as a square cut out of its photo. For a route it SHALL draw that route's line alone, at the same place on
the photo as the topo viewer, and the square SHALL be cut out around the line. For a block it SHALL show the middle of the photo without
lines. The square SHALL never reach past the photo.

#### Scenario: A line at the edge of the photo

- **WHEN** a route's line lies near one edge of the photo
- **THEN** the whole line SHALL show, and no empty strip beside the photo

#### Scenario: A short line

- **WHEN** a route's line covers a small part of the photo
- **THEN** the square SHALL show at least 0.6 of the photo's shorter side

#### Scenario: A line longer than the photo is wide

- **WHEN** a line is longer than the photo's shorter side
- **THEN** the square SHALL be as large as that side allows and show the middle of the line

#### Scenario: A line that cannot be placed

- **WHEN** a line is stored in pixels and the photo's size is not stored or does not match it
- **THEN** the thumbnail SHALL show the middle of the photo without a line

### Requirement: A thumbnail keeps its place and says nothing

The thumbnail SHALL have its size before the photo arrives. A photo that was not shown since the app started SHALL appear together with its line. When the photo cannot be loaded, what
the row gives in its place SHALL show. A screen reader SHALL NOT hear the thumbnail, and one that is still loading SHALL NOT make the page say that it loads.

#### Scenario: The photo arrives

- **WHEN** a photo arrives that no thumbnail has shown since the app started
- **THEN** it SHALL fade in with its line, also with reduced motion, and nothing beside it SHALL move

#### Scenario: Offline, never seen

- **WHEN** the reader is offline and the photo was never loaded at the thumbnail's size
- **THEN** the row's icon SHALL stand in its place

#### Scenario: Offline, seen before

- **WHEN** the reader is offline and the photo is still cached at the thumbnail's size
- **THEN** the photo SHALL show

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

### Requirement: What a row starts with

In the sheets of areas, sectors and blocks, and in "Belongs to" and "Referenced by" on a route's page, a row that has a topo SHALL start with its thumbnail, and one without SHALL start, once its name is known, with
the icon of its kind on a tile of the same size and corners. The text of all rows SHALL start at the same place. A row SHALL be as high with a photo as with an icon and while the photo loads.

#### Scenario: Routes with and without a line

- **WHEN** a reader opens a block with a photo, one drawn route and one that is not drawn
- **THEN** the first row starts with the photo cut out around its line, the second with the route's icon, and both names start at the same place

#### Scenario: An area among the rows

- **WHEN** a list holds an area or a sector
- **THEN** its row starts with the icon

#### Scenario: The topo comes after its row

- **WHEN** a row stands with its icon and its topo arrives in the first sync
- **THEN** the icon and the photo SHALL fade into each other, also with reduced motion, and the row SHALL keep its height

#### Scenario: The name is still loading

- **WHEN** a row has no name yet and no topo
- **THEN** it SHALL NOT show the icon

### Requirement: A thumbnail that was there comes back at once

A photo that a thumbnail has shown since the app started, and that is still on the device, SHALL be there without a fade or a pulse when a row draws it again.

#### Scenario: A step to a sibling

- **WHEN** a reader steps to another route of the same block
- **THEN** the block's photo in "Belongs to" SHALL be there at once in the new content

#### Scenario: The same page again

- **WHEN** a reader leaves a route's page and opens it again
- **THEN** the block's photo SHALL be there with the block's name, without a fade

#### Scenario: Gone from the device since, online

- **WHEN** such a photo is no longer cached and the reader is online
- **THEN** a still ground SHALL show, with the route's line on it, until the photo is loaded

#### Scenario: Gone from the device since, offline

- **WHEN** such a photo is no longer cached and the reader is offline
- **THEN** the row SHALL show the icon
