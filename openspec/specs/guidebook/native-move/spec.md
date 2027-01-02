# guidebook/native-move Specification

## Purpose

Lets a maintainer move one area, sector, block or route to another parent in the native app, online and offline, with
the rules of `guidebook/moves`.

## Requirements

### Requirement: Move opens a page that starts among the siblings

The More menu of an area, a sector, a block and a route SHALL offer Move to a person who may edit it. It SHALL open a
page that names what moves and starts at the level its siblings are chosen from.

#### Scenario: Moving a block

- **WHEN** a maintainer chooses Move on a block of sector North, which lies in area Harz
- **THEN** the page shows the content of Harz, with North marked as the place it is in

#### Scenario: A person who may not edit it

- **WHEN** a link opens the move page of a block the person may not edit
- **THEN** the page says so and offers no destination

### Requirement: One button names the destination

A button at the bottom SHALL name the opened place and SHALL be the only control that moves. Where the opened place
cannot take what moves, or a search is typed, a text SHALL stand in its room and say why or what to do first. Under a
search without a match the room SHALL stay empty: the page says that nothing was found. The list SHALL keep its height
when they change places.

#### Scenario: A sector is open

- **WHEN** a maintainer moving a block opens sector South
- **THEN** the button reads "Move to South"

#### Scenario: The place it is in

- **WHEN** the opened place is the one it lies in now
- **THEN** there is no button, and the text says that it is already here

#### Scenario: The list is longer than the screen

- **GIVEN** a level with more rows than fit
- **WHEN** it is scrolled
- **THEN** the rows run on under the button and fade out there, and the last one can be scrolled clear of it
- **AND** under a text in place of the button the rows are gone, so that it stays readable

#### Scenario: The keyboard is open

- **WHEN** the search has the focus
- **THEN** the button or the text at the bottom stands above the keyboard, and the last row can be scrolled clear of it

#### Scenario: The keyboard is open in a low window

- **WHEN** the search has the focus on a phone on its side
- **THEN** the keyboard covers the bottom, so that the list keeps its room

#### Scenario: The keyboard is closed by a drag

- **WHEN** the person drags a list that scrolls, or on an iPhone any list, an empty level or a search without a match
- **THEN** the keyboard closes and the button or the text goes back to the bottom

### Requirement: Every row that cannot be opened says why

A row that the move rules out SHALL be weak, SHALL NOT open and SHALL carry its reason, a sector while an area is moved
included. A row that only shows what an opened place holds is neither weak nor pressed. A place that cannot take what
moves but leads to one that can SHALL open as any other, and the text at the bottom says what to do there.

#### Scenario: A sector while an area is moved

- **WHEN** a maintainer moving an area opens a level that holds a sector
- **THEN** the sector's row reads "A sector can't hold areas" and does not open

#### Scenario: An area that holds areas while a block is moved

- **WHEN** a maintainer moving a block opens the region
- **THEN** the areas in it are not weak and open, and the text at the bottom says to open a sector

### Requirement: Lost topo lines are asked about before the move

A route drawn on photos of its old block SHALL only move after the person has agreed to a question that names the number
of lines. Cancelling SHALL leave the page as it was.

#### Scenario: A route with three lines

- **WHEN** a maintainer presses "Move to Block 1" for a route drawn three times on its old block
- **THEN** a question names the 3 lines, and nothing moves until it is confirmed

### Requirement: The page closes at once and offers Undo

The page SHALL close as soon as the move is stored on the device, online and offline, and a toast SHALL name the
destination and offer Undo by the rules of `guidebook/moves`. Where the old parent is gone, the toast SHALL offer none.

#### Scenario: Without a connection

- **WHEN** a maintainer moves a block in airplane mode
- **THEN** the page closes, the block shows under its new sector, and "Moved to South" offers Undo

#### Scenario: It cannot be stored

- **WHEN** storing the move on the device fails
- **THEN** the page stays open with the chosen place and a toast says that it failed

#### Scenario: The app ends while Undo is offered

- **WHEN** the app is ended while the toast is open and started again
- **THEN** no Undo is offered, and the answer kept for it is let go

### Requirement: Loading, empty and failed are told apart

While places load, the page SHALL show placeholders in the shape of rows and no loading text. An opened place with
nothing in it SHALL say so and still be a destination. A failed read SHALL say so and offer to try again.

#### Scenario: An empty sector

- **WHEN** a maintainer moving a block opens a sector without blocks
- **THEN** the page says that nothing is here yet, and the button still names the sector

#### Scenario: The read fails

- **WHEN** the places cannot be read from the device
- **THEN** the page says so with a way to try again, and shows neither a button nor a hint

### Requirement: A refused move or merge opens its place

The notice of a refused move, and of a refused merge, SHALL offer "Open" while the place it names is on the device,
unless that route's page already shows. It SHALL show the place where it is now, on the map for an area or a block and
as its page for a route.

#### Scenario: Someone moved the block first

- **WHEN** a move of block 12 is refused and the person presses "Open" on the notice while on the Profile tab
- **THEN** block 12 opens on the map

#### Scenario: From a page over the map

- **WHEN** the person presses "Open" for an area while a route's page is open in the Explore tab
- **THEN** the area opens on the map that is already there, not on a second one

#### Scenario: The place is gone

- **WHEN** the block of a refused move is no longer on the device
- **THEN** the notice offers no "Open"
