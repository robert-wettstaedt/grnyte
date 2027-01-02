## ADDED Requirements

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
