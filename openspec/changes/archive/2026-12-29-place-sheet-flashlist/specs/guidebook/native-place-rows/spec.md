# Native place rows

## ADDED Requirements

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
