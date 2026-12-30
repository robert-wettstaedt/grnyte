# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Rows for a screen reader

Each row of a place and each search result SHALL be one button that says its name and what it is, and for a route how the reader did on it, if they logged it, and its grade and rating in words.

#### Scenario: A graded route

- **WHEN** a screen reader reaches the row of the route Karma, 8A with two stars, which the reader never logged
- **THEN** it says the name, "Route", the grade and the rating, as one button

#### Scenario: A flashed route

- **WHEN** the reader flashed that route
- **THEN** it says "Flashed" between "Route" and the grade
