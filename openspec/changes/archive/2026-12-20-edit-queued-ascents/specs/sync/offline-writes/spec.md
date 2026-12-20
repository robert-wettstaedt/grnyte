## MODIFIED Requirements

### Requirement: A row waiting to upload cannot be edited or deleted

A row created by a queued write SHALL NOT be edited or deleted until the server's copy has reached the device. Trying SHALL say it is waiting to upload. A queued emoji is the exception: tapping it again SHALL queue the new state behind the earlier one. A queued comment is the other exception: it SHALL be possible to answer it and delete it with Undo, each queued behind its create. An area, block, route or ascent with a queued edit SHALL be possible to edit again, the new edit queued behind the earlier one. An area, block or route created by a queued write SHALL be possible to edit, delete with Undo, move, merge, reorder, and add children, ascents, topo lines and a favorite to, each queued behind its create. An area, block or route with a queued edit, move or reorder, or the survivor of a queued merge, SHALL be possible to edit, move, merge, reorder and delete again, each queued behind the earlier write. An ascent created by a queued write SHALL be possible to edit and delete, each queued behind its create; its edit form SHALL say photos and videos can be added once it has uploaded, and SHALL NOT take any before then.

#### Scenario: An ascent not uploaded yet

- **WHEN** a climber looks at an ascent that has not uploaded yet
- **THEN** it offers edit and delete but no link to its own page, and says it is waiting to upload

#### Scenario: Editing an ascent logged offline

- **WHEN** a climber logs an ascent offline, then opens its edit form and changes its notes
- **THEN** the form opens with what was typed when logging it and says photos and videos are available once it is uploaded, the row shows the new notes at once, and once online the server holds one ascent with the new notes and one activity entry for its logging

#### Scenario: Taking back an emoji offline

- **WHEN** a member taps an emoji offline and taps it again before it uploads
- **THEN** the chip shows it cleared, and once online the server ends with no emoji from them and notifies nobody

#### Scenario: Answering a comment not uploaded yet

- **WHEN** a member comments offline and answers their own comment before it uploads
- **THEN** both show at once, the answer under the comment, and once online both reach the server with the answer under the comment

#### Scenario: Editing a route twice offline

- **WHEN** a maintainer changes a route's grade offline, opens its edit form again and changes its name
- **THEN** the form opens with the new grade, and once online the route has both the new grade and the new name

#### Scenario: Editing an ascent twice offline

- **WHEN** a climber changes an uploaded ascent's notes offline, then opens it again and changes its rating
- **THEN** the ascent still offers Edit, the form opens with the new notes, and once online the ascent has both

#### Scenario: Editing a block added offline

- **WHEN** a maintainer adds a block offline, then opens its edit form and changes its name
- **THEN** the form opens with what was typed at the add, and once online the server holds one block with the new name and one activity entry for its creation

#### Scenario: Building a sector offline

- **WHEN** a maintainer adds a sector offline, adds a block to it, adds a route to the block, and logs an ascent on that route
- **THEN** each shows at once under its parent, and once online the server holds all of them under one another, sent in the order they were made

#### Scenario: A topo line for a route added offline

- **WHEN** a maintainer adds a route offline to an uploaded block whose topo photo is on the device, and draws its line
- **THEN** the line shows at once, and once online it is sent after the route and the server holds it on that route

#### Scenario: Moving a block twice offline

- **WHEN** a maintainer moves a block to sector South offline, then moves it on to sector East
- **THEN** the second move starts from South, and once online the block is in East and its history shows both moves

### Requirement: Writes that depend on a refused create are refused with it

When the server refuses a queued create, every later queued write that names the row it would have made, or a row such a refused write would have made, SHALL be refused on the device without being sent. When the server refuses a queued edit of an area, block, route, topo or ascent, every later queued edit of that same one SHALL be refused on the device without being sent. When the server refuses a queued move, merge or reorder, every later queued move, merge or reorder naming one of the same areas, blocks, routes or topos SHALL be refused on the device without being sent. They SHALL show under the first refusal as one notice, and dismissing it SHALL dismiss them all. The text such a group offers back SHALL hold every refused comment's text, in the order they were written. A group under a refused create of an area, block, route or ascent is the exception: it SHALL be kept until it is saved again or discarded, as "A refused create can be saved again with its dependents" says.

#### Scenario: A comment with an answer and its delete

- **WHEN** a member comments offline, answers it, deletes the answer, and the server refuses the comment
- **THEN** neither the answer nor its delete is sent, one notice says the comment was not saved, and the text it offers back holds the comment and the answer

#### Scenario: An answer to an answer

- **WHEN** a member comments offline, answers it, answers that answer, and the server refuses the first comment
- **THEN** neither answer is sent, and all three texts are under the one notice

#### Scenario: A later write that does not depend on it

- **WHEN** a member comments offline on two cards and the server refuses the first comment
- **THEN** the second comment is sent and applied

#### Scenario: After a reload

- **WHEN** the server refuses a member's queued comment, the app is reloaded before its answer is sent, and the device comes back online
- **THEN** the answer is still refused without being sent, under the same notice

#### Scenario: Two edits of one route

- **WHEN** a maintainer edits a route twice offline, edits a block, and logs an ascent on the route, and the server refuses the first route edit
- **THEN** the second route edit is refused without being sent, under the first one's notice, and the block edit and the ascent are applied

#### Scenario: An edit of a refused block

- **WHEN** a maintainer adds a block offline, edits it, and the server refuses the block
- **THEN** the edit is not sent and waits with the block under its notice

#### Scenario: A reorder after a refused move

- **WHEN** a maintainer moves block 12 into sector South offline, then reorders South's blocks, and the server refuses the move
- **THEN** the reorder is refused without being sent, under the move's notice

#### Scenario: A move of a block whose create is refused

- **WHEN** a maintainer adds a block offline, moves it to another sector, and the server refuses the block
- **THEN** the move is not sent and waits with the block under its notice

#### Scenario: An edit of a refused ascent

- **WHEN** a climber logs an ascent offline, edits it, and the server refuses the ascent
- **THEN** the edit is not sent and waits with the ascent under its notice

#### Scenario: Two edits of one ascent

- **WHEN** a climber edits an uploaded ascent twice offline, and the server refuses the first edit
- **THEN** the second edit is refused without being sent, under the first one's notice

### Requirement: A refused create can be saved again with its dependents

A refused create of an area, block, route or ascent SHALL keep its dependent writes, unchanged, under one notice that names it and counts them. Open SHALL fill its add form with what was typed and say what to fix. Saving SHALL send it again under the same device id, then its dependents in their original order. Discard SHALL drop the group, with Undo. Copy SHALL offer the group's text.

#### Scenario: A sector refused for its name

- **WHEN** a maintainer adds a sector offline with three blocks, and the server refuses the sector because a sector of that name was added meanwhile
- **THEN** one notice says the sector was not added and that 3 more changes wait with it, and Open fills the add form with the sector's name marked

#### Scenario: Saved again

- **WHEN** the maintainer renames the sector in the reopened form and saves
- **THEN** the sector and its three blocks reach the server in their original order, under the new name

#### Scenario: Discarded

- **WHEN** the maintainer taps Discard on the notice
- **THEN** the sector and its blocks leave the device, Undo brings them back, and nothing is sent

#### Scenario: An ascent refused with an edit behind it

- **WHEN** a climber logs an ascent offline with the notes "wet", edits the notes to "wet, slopey", and the server refuses the ascent
- **THEN** one notice says the ascent was not saved and that 1 more change waits with it, Open fills the add form with "wet", Copy offers "wet" and then "wet, slopey", and saving sends the ascent and then the edit, so the server holds "wet, slopey"
