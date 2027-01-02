# sync/offline-writes Specification

## Purpose

Which writes the app keeps on the device until they can be sent, how they show before the server confirms them, what a person learns when the server refuses one later, and what happens to writes still waiting when the account signs out.

## Requirements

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

### Requirement: A form waits briefly for the server when online

When a queueable write is made from a form while the device is online, the form SHALL wait up to about 10 seconds for the server's answer and SHALL show a refusal on the form as for any other write. Offline, or when no answer arrives in time, the form SHALL finish and say that the write is saved on this device and will upload once online. In the native app the wait SHALL also end as soon as the device goes offline.

#### Scenario: A refusal while online

- **WHEN** a climber online logs an ascent on a route that was deleted a moment earlier
- **THEN** the form shows the refusal and keeps the typed values

#### Scenario: Offline

- **WHEN** a climber logs an ascent offline
- **THEN** the form finishes at once and says the ascent is saved on this device and will upload once online

#### Scenario: The network goes while a native form waits

- **WHEN** a climber saves in the native app while online and the network goes before the server answers
- **THEN** the form stops waiting, finishes and says the ascent is saved on this device and will upload once online

### Requirement: A write with photos attached is not queued

A write whose form has photos or videos attached SHALL NOT be queued: it SHALL be sent at once like any other write, refused while offline, and its failure SHALL be reported on the form. While offline, the form SHALL NOT take new photos or videos and SHALL say that they need a connection.

#### Scenario: Logging an ascent with a photo offline

- **WHEN** a climber attached a photo while online, loses the connection, and saves
- **THEN** the form shows the offline message, keeps the values and the photo, and nothing is queued

#### Scenario: Adding a photo offline

- **WHEN** a climber opens the ascent form while offline
- **THEN** the photo field cannot be used and says photos need a connection

### Requirement: A refusal that arrives later is shown until dismissed

When the server refuses a queued write after its form has finished, the device SHALL keep the refusal with the application's message and the values that were entered. A notice SHALL show every refusal not yet dismissed, naming what the write was about when it is still on the device, offering to dismiss it and, when the form's subject is still on the device, to open the form again with those values. It SHALL stay across reloads until dismissed. The queued row SHALL disappear, and a refused edit's values SHALL give way to the server's. For a refused edit of an area, block, route, topo or ascent, dismissing is "Discard my edit": the notice hides at once and a toast offers Undo, and the refusal is deleted only when the toast closes.

#### Scenario: The route was deleted while the climber was offline

- **WHEN** a climber logs an ascent offline, the route is deleted meanwhile, and the device comes back online
- **THEN** the ascent disappears from the lists, and a notice says it could not be saved and why, offering only to dismiss it

#### Scenario: Opening a refusal

- **WHEN** a queued ascent was refused because the server failed on it three times, and its route still exists
- **THEN** the notice offers to open it, and opening it shows the ascent form for that route filled with the entered values

#### Scenario: Dismissed

- **WHEN** the climber dismisses the refusal
- **THEN** the notice no longer shows it, also after a reload

#### Scenario: A refused route edit

- **WHEN** a maintainer's offline grade change to route "Kante" is refused because another member changed its grade first
- **THEN** the route shows the other member's grade, and the notice names route "Kante" and says someone else changed it before them, offering Open, which shows the route's conflict form filled with the offline values, and "Discard my edit"

#### Scenario: A refused edit discarded

- **WHEN** the maintainer discards that edit and the toast closes
- **THEN** the notice no longer shows it, also after a reload

### Requirement: A queued create applies once however late it is sent

A create sent from the queue SHALL carry an id made on the device. However often and however late it is sent, the server SHALL make at most one row for that id. An id that already belongs to another person's row SHALL be refused without revealing anything about that row.

#### Scenario: Sent again after five weeks

- **WHEN** a queued ascent was applied but its answer was lost, and the device sends it again five weeks later
- **THEN** there is still one ascent, and the answer names it

#### Scenario: Another person's id

- **WHEN** a request creates an ascent with an id that another member's ascent has
- **THEN** it is refused, nothing is written, and the answer says nothing about the other ascent

### Requirement: Signing out does not silently drop queued writes

Signing out on the device SHALL first try to send any queued writes when the device is online. If writes remain, the person SHALL be asked before they are discarded, and may choose to wait instead. Marking the inbox read and the feed's seen mark are tried like any queued write but SHALL NOT count when asking: a mark still unsent SHALL be discarded without asking, and those notifications SHALL show as unread again. A session ended from elsewhere SHALL remove the device's data as today, queued writes included. An expired access token is not a sign-out: the queued writes SHALL be sent once it is renewed.

#### Scenario: Signing out with one ascent left

- **WHEN** a climber signs out offline with one ascent not uploaded
- **THEN** they are told that one change has not uploaded and will be lost, and can wait or sign out anyway

#### Scenario: Signing out after reading offline

- **WHEN** a member opens the feed and the inbox offline, queues nothing else, and signs out
- **THEN** they are signed out without being asked, and after signing in again those notifications show as unread

#### Scenario: Signed out from another device

- **WHEN** a climber's session on a phone is ended from a laptop while an ascent is queued on the phone
- **THEN** the phone's data is removed, the queued ascent with it, and nothing is sent

#### Scenario: A token that expired offline

- **WHEN** a climber's access token expires during two days offline with an ascent queued, and the phone comes back online
- **THEN** the token is renewed and the ascent is sent

### Requirement: A resent emoji tap applies once

An emoji tap SHALL carry whether it holds or clears that emoji. However often it is sent, the server SHALL end in that
state and notify the event's or comment's author at most once. A tap that does not say which SHALL still flip, as
before.

#### Scenario: An answer lost on the way

- **WHEN** a member's emoji tap is applied but its answer is lost, and the device sends it again
- **THEN** the member still holds the emoji, and the author has one notification

#### Scenario: A tab from before the release

- **WHEN** a tab loaded before the release taps an emoji the member already holds
- **THEN** the emoji is cleared, as before

### Requirement: A resent inbox mark applies once

Marking the inbox read SHALL name the time of the newest notification it covers. However often it is sent, the server
SHALL mark read only unread notifications from that time or before; a notification created, or made unread again,
after it SHALL stay unread. A mark that names no time SHALL still mark every unread notification, as before. The feed's seen mark SHALL only ever move forward, so a resent or late one never moves it back.

#### Scenario: An answer lost on the way

- **WHEN** a member's inbox mark is applied but its answer is lost, a notification for them arrives, and the device
  sends the mark again
- **THEN** the new notification stays unread

#### Scenario: A notification made unread again before the resend

- **WHEN** a member's inbox mark is queued, an older notification of theirs that was already read is made unread
  again by a new reaction, and the mark is then sent
- **THEN** that notification stays unread

#### Scenario: A late feed mark

- **WHEN** a feed mark from an offline phone arrives after a newer one from a laptop
- **THEN** the seen mark stays at the laptop's newer entry

#### Scenario: A tab from before the release

- **WHEN** a tab loaded before the release opens the inbox
- **THEN** every unread notification is read, as before

### Requirement: Removing another member's comment needs a connection

A region admin removing another member's comment SHALL NOT be queued. Offline it SHALL be refused as offline, as any write that is not queueable.

#### Scenario: A region admin removes a comment offline

- **WHEN** a region admin tries to remove another member's comment while offline
- **THEN** the removal is refused as offline, and nothing is kept for later

### Requirement: A refused comment offers its text back

The notice for a refused comment SHALL offer to open its thread with the composer filled with the comment's text while its card is on the device, and to copy the text when it is not. Opening or copying SHALL NOT dismiss the refusal.

#### Scenario: A refused comment on a card still on the device

- **WHEN** a member's queued comment is refused because the server failed on it three times, and its card is still on the device
- **THEN** the comment disappears from the thread, and the notice offers to open the thread with the composer filled with the comment's text

#### Scenario: A refused comment on a card that is gone

- **WHEN** a member comments offline on a card whose event is deleted meanwhile
- **THEN** the notice offers to copy the comment's text and to dismiss it, and copying puts the text on the clipboard

### Requirement: A row created offline is named by its device id

A row a queued write creates SHALL get its id on the device: a random id the device makes for that row (its device id), never a server number. Queued writes SHALL be able to name the row by that id before and after it uploads, and so SHALL writes that are not queued on a comment; an area, block or route SHALL be named by it in queued writes and its page URL only, other actions waiting for its server copy. The server SHALL apply them to the row the create made. A write naming a device id that has no row on the server, or one a deleted row had, SHALL be refused as not found, and a device id SHALL NOT be given to a second row.

#### Scenario: Answering before the upload

- **WHEN** a member comments offline, answers that comment, and comes back online
- **THEN** the server holds the answer under the comment the first write made

#### Scenario: Deleting after the upload

- **WHEN** a member's offline comment has uploaded and they delete it from a tab that still names it by its device id
- **THEN** the comment is deleted on the server

#### Scenario: An id the server never saw

- **WHEN** a write names a comment by a device id that no row on the server has
- **THEN** it is refused as not found, and nothing is written

#### Scenario: The id of a deleted block

- **WHEN** a block was deleted for good, and another member sends a create naming its device id
- **THEN** the create is refused as not found, and writes still naming that id never reach the new member's row

### Requirement: A row deleted before its create uploads never reaches the server

When a queued delete removes a row whose queued create was never tried, and no other queued create refers to that row, the device SHALL send neither, nor any queued write that refers to the row, and no one SHALL be notified. When the row is an area, block or route whose offline-made children's creates were never tried either, the device SHALL send none of the subtree. A create tried once, answered or not, SHALL be sent with its delete. Undo SHALL bring the row back, also after the decision, and what was dropped with it is then sent, also the create and the delete of a child deleted before it or after the Undo. When a queued move, merge, reorder or line save names the row or one made under it and changes any other row than the deleted one, the device SHALL send everything in order, the delete last, instead of dropping it. Other writes SHALL be sent in order.

#### Scenario: Written and deleted offline

- **WHEN** a member comments offline, deletes the comment, and comes back online
- **THEN** nothing is sent for it, the server holds no such comment, and the card's author is not notified

#### Scenario: Sent without an answer, then deleted

- **WHEN** a member's queued comment is sent but its answer is lost, the member deletes it before the device sends it again, and the device comes back online
- **THEN** the comment and the delete are both sent, and the server ends with the comment deleted

#### Scenario: Undo after the decision

- **WHEN** a member comments offline, deletes the comment, the device decides not to send it, and the member then taps Undo
- **THEN** the comment shows again and reaches the server once when the device is online

#### Scenario: Decision kept across a held write

- **WHEN** a member comments offline and deletes it, behind a write the server fails on, and the app reloads before that write is sent again
- **THEN** neither the comment nor its delete is ever sent, and no refusal shows for it

#### Scenario: Deleted and undone offline

- **WHEN** a member comments offline, deletes the comment, taps Undo, and comes back online
- **THEN** the comment reaches the server once, the card's author is notified once, and nothing about the delete is sent

#### Scenario: With an answer waiting

- **WHEN** a member comments offline, answers it, deletes the first comment, and comes back online
- **THEN** both are sent, the delete is sent after them, and the thread shows the answer under the "Deleted by its author" placeholder

#### Scenario: Deleted after it uploaded

- **WHEN** a member's comment uploaded while online, and they delete it while offline
- **THEN** the delete is sent once the device is online, as any queued write

#### Scenario: A sector deleted offline with its blocks

- **WHEN** a maintainer adds a sector offline with two blocks and a route, then deletes the sector, and comes back online
- **THEN** nothing of the sector, its blocks or the route is sent, and the server holds none of them

#### Scenario: Undo brings the subtree back

- **WHEN** a maintainer adds a sector offline with a block, deletes the sector, and taps Undo
- **THEN** the sector and its block show again, and once online both reach the server once

#### Scenario: One child was already tried

- **WHEN** a maintainer's offline block was sent without an answer, and the maintainer then deletes its offline sector
- **THEN** the sector, the block and the delete are all sent, and the server ends with the sector deleted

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

### Requirement: Deleting or restoring a comment applies once

However often and however late a delete or a restore of one's own comment is sent, the server SHALL end in the state it names. A delete of a comment that is already deleted, by its author or by a region admin, SHALL answer as applied and change nothing. A restore of a comment that already stands SHALL answer as applied. A restore after the one-day window SHALL be refused, as it is today.

#### Scenario: A delete sent again after its id expired

- **WHEN** a member's queued delete was applied, its answer was lost, and the device sends it again after the server forgot its write id
- **THEN** it answers as applied, and the comment stays deleted

#### Scenario: Deleted on two devices

- **WHEN** a member deletes the same comment on a laptop and, offline, on a phone that later comes online
- **THEN** the phone's delete answers as applied, and no refusal notice shows

#### Scenario: Restore sent twice

- **WHEN** a member's restore was applied and is sent again
- **THEN** it answers as applied, and the comment stands once

#### Scenario: A restore too late

- **WHEN** a restore of a member's comment arrives more than a day after the server applied its delete
- **THEN** it is refused, and the comment stays deleted

### Requirement: Areas, blocks and routes can be created offline

A person who may add an area, a block or a route SHALL be able to save its add form offline. The entity SHALL show at once under its parent with the "Not uploaded yet" mark, and its page SHALL open. Its create SHALL be sent once the device is online and apply once however often it is sent.

#### Scenario: A block added at the crag

- **WHEN** a maintainer adds a block to a sector in airplane mode
- **THEN** the form finishes at once, the block shows in the sector with "Not uploaded yet", its page opens, and once online the server holds it once

#### Scenario: A create sent twice

- **WHEN** a queued route create is sent, its answer is lost, and the device sends it again
- **THEN** the server holds one route, and the second send answers as the first

#### Scenario: The creation time

- **WHEN** a block added offline on Monday uploads on Wednesday
- **THEN** its created time and its activity entry are Wednesday's, the time the server received it

### Requirement: An entity made offline has a page that follows it to its numbered URL

An area, block or route made offline SHALL open at a URL that names its device id. Once its server copy has reached the device, that URL SHALL forward to the entity's numbered URL, and a link copied from it SHALL keep opening the entity on any device it has synced to.

#### Scenario: Opened before the upload

- **WHEN** a maintainer taps a block they added offline
- **THEN** its page opens under its device id with its name and the "Not uploaded yet" mark

#### Scenario: The page after the upload

- **WHEN** the block's page is open and its server copy reaches the device
- **THEN** the address becomes the block's numbered URL without leaving the page or adding a history entry

### Requirement: Deleting and restoring an area, block or route works offline and applies once

Deleting or restoring an area, a block or a route SHALL work offline. A delete SHALL be hard or soft by the same rule as online. Its Undo SHALL restore the entity whether the delete is still on the device, waiting for its answer, or answered, while the toast is open. A delete or restore sent twice SHALL apply once.

#### Scenario: Undo before the delete was sent

- **WHEN** a maintainer deletes an uploaded route offline and taps Undo
- **THEN** the route shows again, and nothing about the delete is sent

#### Scenario: Undo while the answer is on its way

- **WHEN** a maintainer taps Undo while a sent delete has no answer yet
- **THEN** the Undo button shows pending, and the route is restored once the answer arrives

#### Scenario: Undo minutes after the answer

- **WHEN** a maintainer deleted a block offline, the delete uploaded and was answered, and five minutes later the maintainer taps Undo in the still-open toast
- **THEN** the block comes back with its routes, as an online Undo would

#### Scenario: A delete sent twice

- **WHEN** a queued delete is sent, its answer is lost, and the device sends it again
- **THEN** the entity is deleted once, and the second send answers as the first

#### Scenario: A delete sent after its write is forgotten

- **WHEN** a queued delete applied, and the device sends it again after the server forgot its write id
- **THEN** it answers as applied, nothing else changes, and no Undo snapshot is offered

#### Scenario: Undo after a lost answer

- **WHEN** a delete was sent but its answer was lost, and the maintainer taps Undo before it is sent again
- **THEN** Undo waits while the delete is sent again, then restores the entity from its answer

#### Scenario: Undone alone, then moved

- **WHEN** a maintainer offline deletes a block and then its sector, taps only the block's Undo, and moves the block to another sector
- **THEN** the block shows in the other sector, the server gets the move before the sector's delete and keeps the block, and the move offers no Undo

### Requirement: Deleting an ascent works offline

Deleting an ascent SHALL work offline, after the same confirm dialog as online, with no Undo. It SHALL apply once however often it is sent.

#### Scenario: An ascent deleted at the crag

- **WHEN** a climber confirms deleting an uploaded ascent in airplane mode
- **THEN** the ascent goes from the list at once, and once online the server deletes it once

### Requirement: A favorite tap works offline

Saving or unsaving an area, a block or a route SHALL work offline, also on an entity made offline. The tap SHALL show at once, and the server SHALL end in the state of the last tap however often a tap is sent. A favorite of an entity whose create is refused SHALL be refused with it, and one of an entity never sent SHALL be dropped with it.

#### Scenario: Saved offline

- **WHEN** a climber saves a route in airplane mode, then comes back online
- **THEN** the route shows saved at once, and once online the server holds one favorite

#### Scenario: On a route added offline

- **WHEN** a maintainer adds a route offline and saves it as a favorite
- **THEN** the favorite is sent after the route's create, and the server holds it on that route

### Requirement: A refused create can be saved again with its dependents

A refused create of an area, block, route or ascent SHALL keep its dependent writes, unchanged, under one notice that names it and counts them. Open SHALL fill its add form with what was typed and say what to fix. A refused create of an area under a parent that is no longer on the device SHALL have no Open, unless it was refused for that parent. Saving SHALL send it again under the same device id, then its dependents in their original order. Discard SHALL drop the group, with Undo. Copy SHALL offer the group's text.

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

#### Scenario: An area whose parent left the device after the refusal

- **WHEN** an area added offline is refused for its name, and its parent area is deleted before the notice is opened
- **THEN** the notice has no Open, and Copy and Discard still work

### Requirement: A refused create asks where it belongs when its parent cannot hold it

When a create is refused because its parent was deleted, became the other kind, or was merged, the reopened add form SHALL say so, leave "Belongs to" empty, and offer a picker of places that can hold it. Saving SHALL send it under the place picked. A create SHALL NOT follow a merge on its own.

#### Scenario: The parent was merged

- **WHEN** a block added offline is refused because its sector was merged into another
- **THEN** the form says which sector it was merged into and asks where the block belongs, and saving sends it under the place picked

#### Scenario: The parent now holds the other kind

- **WHEN** an area added offline is refused because its parent now holds blocks
- **THEN** the form says the parent holds blocks and cannot hold areas, and asks where the area belongs

#### Scenario: The parent was deleted

- **WHEN** a block added offline is refused because its sector was deleted
- **THEN** Open still opens the form, asking where the block belongs, and Copy offers its text

### Requirement: Actions that are not queued wait for the server's copy

On an area, block or route whose server copy has not reached the device, sharing, reporting and adding photos or a topo SHALL show disabled with "Available once it's uploaded". Offline they SHALL keep needing a connection as before.

#### Scenario: Sharing a block not uploaded yet

- **WHEN** a maintainer opens the menu of a block they added offline, while online and before its server copy arrives
- **THEN** Share shows disabled with "Available once it's uploaded", and becomes available once the copy arrives

#### Scenario: Moving a block not uploaded yet

- **WHEN** a maintainer opens the menu of a block they added offline, before its server copy arrives
- **THEN** Move and Merge are offered

### Requirement: A refused move, merge or reorder opens where it can be made again

The notice for a refused move SHALL offer to open the first moved entity, for a refused merge the source, for a refused
block reorder the area's reorder page and for a refused topo reorder the block's topo editor, each with the current
state, and to dismiss it. It SHALL offer no text to copy.

#### Scenario: A refused merge

- **WHEN** a maintainer's offline merge of route 7 into route 9 is refused because route 9 was renamed first
- **THEN** route 7 shows again at once, and the notice names the merge, says someone else changed route 9 first, and offers Open, which shows route 7's page, and dismiss

### Requirement: Deleting a topo photo works offline and applies once

Deleting one's own topo photo SHALL work offline, after the same confirmation as online and with no Undo. The photo
and its lines SHALL leave the device at once. A delete sent twice, or sent again after the server forgot its write
id, SHALL apply once. Line saves queued before it SHALL be sent first. A moderator removal SHALL need a connection.

#### Scenario: Deleting a photo at the crag

- **WHEN** a maintainer deletes a topo photo offline and confirms
- **THEN** the photo and its lines disappear from the topo editor and the block's page, and the photo is deleted on the server once the phone is back online

#### Scenario: A delete sent again

- **WHEN** a queued photo delete applied, its answer was lost, and the device sends it again after the server forgot its write id
- **THEN** it answers as applied and nothing else changes

#### Scenario: Lines drawn on a deleted photo

- **WHEN** a maintainer draws a line on a topo photo offline and then deletes that photo offline
- **THEN** the line save and then the delete are sent, and the photo ends deleted with its lines

#### Scenario: Removing someone else's photo offline

- **WHEN** a moderator opens the removal of another member's topo photo while offline
- **THEN** the removal says it needs a connection and nothing is queued

### Requirement: An Undo sends every write the dropped row carried

When the device decided to send nothing for a row made offline and the person then taps Undo, the device SHALL send the row's create and then every other write queued on that row or on a row made under it, in the order they were made. Each SHALL apply once. Unless one is refused, the server SHALL end with what the device shows. A child deleted before its parent SHALL end deleted: its create and its delete are both sent.

#### Scenario: Edited, deleted, undone

- **WHEN** a maintainer adds route "Karma" offline, renames it to "Karma neu", deletes it, the device decides to send nothing, and the maintainer taps Undo
- **THEN** the server gets the route and then the rename, and ends with "Karma neu"

#### Scenario: Moved, saved and drawn

- **WHEN** a maintainer adds a route offline, moves it to another block, saves it as a favorite and draws its line on a topo, deletes it, and taps Undo after the device decided to send nothing
- **THEN** the server ends with the route on the other block, saved, with its line

#### Scenario: Edited again between two deletes

- **WHEN** a maintainer deletes an edited offline route, taps Undo, edits it again and deletes it again, all of it unsent, and then taps Undo
- **THEN** the server gets the route once and both edits in their order

#### Scenario: A block deleted before its sector

- **WHEN** a maintainer adds a sector offline with two blocks, deletes one block, then deletes the sector, and taps the sector's Undo after the device decided to send nothing
- **THEN** the server ends with the sector and the remaining block, and the deleted block is not on it

#### Scenario: Undo refused

- **WHEN** the server refuses the route an Undo sends again
- **THEN** its edits are refused with it, unsent, and one notice names the route and counts them

#### Scenario: Only the block of a deleted sector undone

- **WHEN** a maintainer adds a sector with a block offline, renames the block, deletes the block, then the sector, and taps only the block's Undo
- **THEN** the server refuses the block, because its sector is gone, and one notice names the block and counts the rename

#### Scenario: Undo interrupted

- **WHEN** an Undo sends a sector again, the server refuses a block in it, and the connection drops before the rest is sent
- **THEN** the next try refuses the block's routes unsent under the block's notice, and sends the writes that do not depend on the block

### Requirement: A refusal survives the app closing

When the server has refused a queued write and the device has stored the refusal, the device SHALL NOT send that write again, also when the app closed before the device finished with it. The refusal SHALL keep its message and its notice. A refusal that was dismissed SHALL stay dismissed. A write queued after the refusal SHALL be sent.

#### Scenario: The app closes right after the refusal

- **WHEN** the server refuses an offline edit, move, merge, reorder or restore, the app closes at that moment, and the person opens it again
- **THEN** the notice shows the refusal with its message, and the write is not sent again

#### Scenario: Dismissed before the retry

- **WHEN** the app closed right after a refusal and the person dismisses the notice before the device is online again
- **THEN** the write is not sent, and the notice does not come back

#### Scenario: Corrected before the retry

- **WHEN** the app closed right after a refused edit and the person saves a corrected edit from the notice
- **THEN** the corrected edit is sent, and the refused one is not

#### Scenario: A refused Undo cut short

- **WHEN** the server refuses the create an Undo sends and the app closes before the writes dropped with it are handled
- **THEN** on the next start they are refused under that notice, and none of them is sent

### Requirement: A write on several rows is not lost with one of them

When a queued move, merge, reorder or line save names a row made offline and changes a row that stays, and the person then deletes the new row, the device SHALL still send that write. An Undo SHALL NOT send an older write over a newer one on a row the Undo is not about.

#### Scenario: A new and an old block moved together

- **WHEN** a maintainer moves a new and an uploaded block together to another sector offline, deletes the new block, and comes back online
- **THEN** the server ends with the uploaded block in the other sector and without the new one

#### Scenario: A new block moved out of a new sector

- **WHEN** a maintainer adds a sector and a block in it offline, moves the block to an uploaded sector, deletes the new sector, and comes back online
- **THEN** the server ends with the block in the uploaded sector and without the new sector

#### Scenario: Moved between an Undo and a second delete

- **WHEN** a maintainer undoes the delete of an unsent sector, moves its block and an uploaded block together to another sector offline, and deletes the new sector again
- **THEN** the server ends with both blocks in the other sector

#### Scenario: The old route moved back before the Undo

- **WHEN** a maintainer moves a new and an uploaded route together offline, moves the uploaded one back, deletes the new one, and taps Undo once online
- **THEN** the uploaded route stays where the device shows it, and the new route is on the block it was moved to
