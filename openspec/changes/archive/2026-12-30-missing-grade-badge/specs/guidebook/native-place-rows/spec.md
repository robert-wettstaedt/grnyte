## ADDED Requirements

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

## MODIFIED Requirements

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
