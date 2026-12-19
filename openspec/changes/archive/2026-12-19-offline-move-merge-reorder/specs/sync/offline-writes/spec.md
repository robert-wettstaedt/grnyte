# Spec Delta

## MODIFIED Requirements

### Requirement: A queued write is kept on the device until it is sent

A write that its mutator marks as queueable SHALL be kept on the device and sent once the device can reach the app server, whether the device was online or offline when the write was made. Closing the app, reloading or restarting the device SHALL NOT lose it. Logging an ascent, deleting one, tapping an emoji, marking the inbox read, the feed's seen mark, one's own comment writes, creating, editing, deleting, restoring and moving an area, a block or a route, merging two areas, blocks or routes, reordering an area's blocks or a block's topos, editing an ascent, setting a block's location, saving topo lines and saving or unsaving a favorite are queueable; every other write keeps the rules of `sync/write-path`.

#### Scenario: An ascent logged in airplane mode

- **WHEN** a climber logs an ascent in airplane mode, closes the app, and opens it again with a connection
- **THEN** the ascent reaches the server and exists there once

#### Scenario: An emoji tapped in airplane mode

- **WHEN** a member taps an emoji on a card in airplane mode, closes the app, and opens it again with a connection
- **THEN** the emoji reaches the server and the card's author is notified once

#### Scenario: The inbox read in airplane mode

- **WHEN** a member opens the inbox in airplane mode, closes the app, and opens it again with a connection
- **THEN** the notifications the inbox showed are read on the server

#### Scenario: The feed read in airplane mode

- **WHEN** a member opens the feed in airplane mode and later reaches a connection
- **THEN** their seen mark on the server moves to the newest entry they were shown, and the push digest does not repeat it

#### Scenario: A comment posted in airplane mode

- **WHEN** a member comments on a card in airplane mode, closes the app, and opens it again with a connection
- **THEN** the comment reaches the server once, and the card's author is notified once

#### Scenario: A route edited in airplane mode

- **WHEN** a maintainer changes a route's grade in airplane mode, closes the app, and opens it again with a connection
- **THEN** the route has the new grade on the server, and its edit history shows the change once

#### Scenario: A block added in airplane mode

- **WHEN** a maintainer adds a block in airplane mode, closes the app, and opens it again with a connection
- **THEN** the block reaches the server and exists there once

#### Scenario: A route moved in airplane mode

- **WHEN** a maintainer moves a route to another block in airplane mode, closes the app, and opens it again with a connection
- **THEN** the route is on the other block on the server, and its edit history shows the move once

#### Scenario: A write that is not queueable

- **WHEN** a region admin removes another member's comment while offline
- **THEN** the removal is refused as offline, and nothing is kept for later

### Requirement: Queued writes are sent in the order they were made

A device SHALL send its queued writes one at a time in the order they were made. A write the server refused SHALL NOT hold back the writes after it, except later edits of the same area, block, route or topo, which are refused with it, and later moves, merges and reorders of the same areas, blocks, routes or topos after a refused move, merge or reorder, which are refused with it. A write that failed on the network, on an unreachable server, on a rate limit or on an access token that could not be renewed SHALL be sent again later, and the writes after it SHALL wait for it. A write the server fails on three times in a row SHALL count as refused with the general failure message.

#### Scenario: A refusal in the middle

- **WHEN** three ascents are queued and the server refuses the second
- **THEN** the first and third are applied

#### Scenario: The server is down

- **WHEN** the device is back online but the app server cannot be reached behind its gateway
- **THEN** the queued writes stay on the device and are sent again later, in the same order

#### Scenario: A write the server always fails on

- **WHEN** the server fails with an internal error on the first of two queued ascents, three times in a row
- **THEN** that ascent counts as refused, the second is sent, and the device's sync goes on

#### Scenario: Two moves of one block

- **WHEN** a maintainer moves a block twice offline, renames it in between, and the server refuses the first move
- **THEN** the second move is refused without being sent, and the rename is applied

### Requirement: A queued write shows at once and is marked until confirmed

A queued write SHALL show its result at once on every screen that shows such rows, and SHALL count in that person's counts and statistics. A row a queued create adds, an area, a block, a route, an ascent or a comment, SHALL carry a "Not uploaded yet" mark; an area, block or route with a queued edit or move SHALL carry it in place of its last-edited time, as SHALL a merge's survivor and an area or block whose blocks or topos a queued reorder orders, and an ascent with a queued edit on its row; a queued emoji or favorite SHALL show as held, and a queued inbox mark as read, without one. A queued delete SHALL remove the row at once, and a queued merge its source. Once the server's copy reaches the device, it SHALL replace the queued one without a gap and any mark SHALL go.

#### Scenario: The route page while offline

- **WHEN** a climber logs an ascent offline and returns to the route
- **THEN** the ascent is in the route's list with the "Not uploaded yet" mark

#### Scenario: Back online

- **WHEN** that ascent is sent and the server's copy arrives
- **THEN** the list shows one ascent, without the mark, and it never disappears in between

#### Scenario: An emoji offline

- **WHEN** a member taps an emoji on a card offline
- **THEN** the chip shows it held, counted and named, with no mark, and stays so when the server's row arrives

#### Scenario: The bell after an offline visit

- **WHEN** a member opens the inbox offline and goes back to the feed
- **THEN** the bell shows no unread at once, with no mark, and stays so when the server's rows arrive

#### Scenario: A comment offline

- **WHEN** a member comments on a card offline
- **THEN** the comment shows in the thread at once, last, with the "Not uploaded yet" mark in place of its time, and once the server's copy arrives it shows once, with the server's time and without the mark, in the same place

#### Scenario: A route edited offline

- **WHEN** a maintainer renames a route offline and returns to its block
- **THEN** the block's route list and the route's page show the new name at once, the route's page with the "Not uploaded yet" mark in place of its last-edited time, and once the server's copy arrives the name stays and the mark goes

#### Scenario: A block added offline

- **WHEN** a maintainer adds a block offline and returns to its sector
- **THEN** the block is in the sector's list with the "Not uploaded yet" mark, and once the server's copy arrives it shows once, without the mark, in the same place

#### Scenario: A block moved offline

- **WHEN** a maintainer moves a block to another sector offline
- **THEN** the block is last in the other sector's list at once and gone from the first, its page carries the "Not uploaded yet" mark in place of its last-edited time, and once the server's copy arrives it stays where it is and the mark goes

### Requirement: A row waiting to upload cannot be edited or deleted

A row created by a queued write SHALL NOT be edited or deleted until the server's copy has reached the device. Trying SHALL say it is waiting to upload. A queued emoji is the exception: tapping it again SHALL queue the new state behind the earlier one. A queued comment is the other exception: it SHALL be possible to answer it and delete it with Undo, each queued behind its create. An area, block, route or ascent with a queued edit SHALL be possible to edit again, the new edit queued behind the earlier one. An area, block or route created by a queued write SHALL be possible to edit, delete with Undo, move, merge, reorder, and add children, ascents, topo lines and a favorite to, each queued behind its create. An area, block or route with a queued edit, move or reorder, or the survivor of a queued merge, SHALL be possible to edit, move, merge, reorder and delete again, each queued behind the earlier write. An ascent created by a queued write SHALL be possible to delete, queued behind its create.

#### Scenario: An ascent not uploaded yet

- **WHEN** a climber looks at an ascent that has not uploaded yet
- **THEN** it offers delete but no edit or link to its own page, and says it is waiting to upload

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

When the server refuses a queued create, every later queued write that names the row it would have made, or a row such a refused write would have made, SHALL be refused on the device without being sent. When the server refuses a queued edit of an area, block, route or topo, every later queued edit of that same one SHALL be refused on the device without being sent. When the server refuses a queued move, merge or reorder, every later queued move, merge or reorder naming one of the same areas, blocks, routes or topos SHALL be refused on the device without being sent. They SHALL show under the first refusal as one notice, and dismissing it SHALL dismiss them all. The text such a group offers back SHALL hold every refused comment's text, in the order they were written. A group under a refused create of an area, block or route is the exception: it SHALL be kept until it is saved again or discarded, as "A refused create can be saved again with its dependents" says.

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

### Requirement: Actions that are not queued wait for the server's copy

On an area, block or route whose server copy has not reached the device, sharing, reporting and adding photos or a topo SHALL show disabled with "Available once it's uploaded". Offline they SHALL keep needing a connection as before.

#### Scenario: Sharing a block not uploaded yet

- **WHEN** a maintainer opens the menu of a block they added offline, while online and before its server copy arrives
- **THEN** Share shows disabled with "Available once it's uploaded", and becomes available once the copy arrives

#### Scenario: Moving a block not uploaded yet

- **WHEN** a maintainer opens the menu of a block they added offline, before its server copy arrives
- **THEN** Move and Merge are offered

## ADDED Requirements

### Requirement: A refused move, merge or reorder opens where it can be made again

The notice for a refused move SHALL offer to open the first moved entity, for a refused merge the source, for a refused
block reorder the area's reorder page and for a refused topo reorder the block's topo editor, each with the current
state, and to dismiss it. It SHALL offer no text to copy.

#### Scenario: A refused merge

- **WHEN** a maintainer's offline merge of route 7 into route 9 is refused because route 9 was renamed first
- **THEN** route 7 shows again at once, and the notice names the merge, says someone else changed route 9 first, and offers Open, which shows route 7's page, and dismiss
