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

### Requirement: A place's list can be switched to selecting

The heading above the rows of an open area, sector or block SHALL end with "Select" for a person who may edit that
place, after the count where there is one. While selecting, it SHALL read "Done", every row SHALL carry a mark at its start and no arrow,
and a tap on a row SHALL tick or untick it and SHALL NOT open it. A ticked row SHALL show and say that it is ticked.

#### Scenario: Ticking three blocks

- **WHEN** a maintainer presses "Select" above the blocks of sector North and taps three rows
- **THEN** the three rows are ticked, no block opens, and the heading ends with "Done"

#### Scenario: Select all

- **WHEN** a list is in select mode and the person presses "Select all"
- **THEN** every row of the list is ticked and the word reads "Deselect all", which unticks them all

#### Scenario: A person who may not edit the place

- **WHEN** a person without edit rights opens sector North
- **THEN** the heading has no "Select", and a long press starts nothing

#### Scenario: A screen reader

- **WHEN** VoiceOver or TalkBack reaches a row while selecting
- **THEN** it names the row as a checkbox and says whether it is ticked

### Requirement: Selecting starts and ends by each system's ways

On Android a long press on a row SHALL start selecting with that row ticked. "Done", Android's back and opening another
place SHALL end selecting and untick every row. Back SHALL end selecting before it leaves the place, also after a move
page was opened and closed.

#### Scenario: A long press on Android

- **WHEN** a maintainer presses a route's row long on an Android phone
- **THEN** selecting starts and that row is ticked

#### Scenario: Back on Android

- **WHEN** a maintainer presses back while selecting
- **THEN** selecting ends, and the place stays open

#### Scenario: Back after a cancelled move page

- **WHEN** a maintainer opens the move page for two ticked rows, closes it and presses back
- **THEN** selecting ends, and the place stays open

#### Scenario: Another place

- **WHEN** a maintainer who is selecting taps another marker and comes back to the first place
- **THEN** neither place is selecting, and no row is ticked

### Requirement: One button moves the selection

While selecting, the bottom of the list SHALL hold what the move page holds there: with no row ticked a text that says
to select what moves, with rows ticked a button that names their number and opens the move page for them. It SHALL show
at every height of the sheet at which rows show, and the list SHALL run on under it and scroll clear of it. Starting to
select SHALL raise the sheet to its full height, so that the heading with "Done" stays free; at full height the rows
SHALL keep their place when it comes and goes.

#### Scenario: Nothing ticked

- **WHEN** a maintainer has pressed "Select" and ticked nothing
- **THEN** a text at the bottom says to select what moves, and there is no button

#### Scenario: Three ticked

- **WHEN** three rows are ticked
- **THEN** the button reads "Move 3 to…", and a press opens the move page

#### Scenario: The sheet at half height

- **WHEN** a maintainer presses "Select" while the place's sheet stands at half height, on an iPhone and on an Android phone
- **THEN** the sheet rises to full height and the text or the button shows without a drag
- **AND** pulled back to half height, it shows at the sheet's visible end

#### Scenario: Cancelling the move page

- **WHEN** a maintainer closes the move page without moving
- **THEN** the place shows again, still selecting, with the same rows ticked

### Requirement: The move page takes several places of one list

Opened for several places, the move page SHALL name their number in its title, SHALL start at the level their siblings
are chosen from, and SHALL rule out a destination by the rules for one place, applied to each of them. The question
about lines on photos SHALL count the lines of all routes that move. One press SHALL move them all, and the toast SHALL
offer one Undo that brings all of them back. Once the move is stored, selecting SHALL end.

#### Scenario: Three blocks to another sector

- **WHEN** a maintainer ticks three blocks of North, opens sector South on the move page and presses "Move to South"
- **THEN** the page closes, the three blocks show under South in the order they had in North, whatever their numbers, and North's list no longer selects

#### Scenario: Without a connection

- **WHEN** the same is done in airplane mode
- **THEN** it looks the same, and the move is sent once there is a connection

#### Scenario: Undo

- **WHEN** the maintainer presses Undo on "Moved to South"
- **THEN** all three blocks are back in North in their old slots

#### Scenario: Two areas, and a level that shows one of them

- **WHEN** a maintainer moving areas A and B sees a level that lists A and B
- **THEN** both rows say that it can't go inside itself and do not open

#### Scenario: One of them is gone

- **WHEN** one of three ticked routes is deleted on another device before the button is pressed
- **THEN** the other two move
