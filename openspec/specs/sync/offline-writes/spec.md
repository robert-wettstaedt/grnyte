# sync/offline-writes Specification

## Purpose

Which writes a PowerSync build keeps on the device until they can be sent, how they show before the server confirms them, what a person learns when the server refuses one later, and what happens to writes still waiting when the account signs out.

## Requirements

### Requirement: A queued write is kept on the device until it is sent

In a PowerSync build, a write that its mutator marks as queueable SHALL be kept on the device and sent once the device can reach the app server, whether the device was online or offline when the write was made. Closing the app, reloading or restarting the device SHALL NOT lose it. Logging an ascent, tapping an emoji, marking the inbox read, the feed's seen mark, one's own comment writes, and editing an area, a block, a route or an ascent, setting a block's location and saving topo lines are queueable; every other write keeps the rules of `sync/write-path`.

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

#### Scenario: A write that is not queueable

- **WHEN** a person moves a route to another block while offline
- **THEN** the move is refused as offline, and nothing is kept for later

### Requirement: Queued writes are sent in the order they were made

A device SHALL send its queued writes one at a time in the order they were made. A write the server refused SHALL NOT hold back the writes after it, except later edits of the same area, block, route or topo, which are refused with it. A write that failed on the network, on an unreachable server, on a rate limit or on an access token that could not be renewed SHALL be sent again later, and the writes after it SHALL wait for it. A write the server fails on three times in a row SHALL count as refused with the general failure message.

#### Scenario: A refusal in the middle

- **WHEN** three ascents are queued and the server refuses the second
- **THEN** the first and third are applied

#### Scenario: The server is down

- **WHEN** the device is back online but the app server cannot be reached behind its gateway
- **THEN** the queued writes stay on the device and are sent again later, in the same order

#### Scenario: A write the server always fails on

- **WHEN** the server fails with an internal error on the first of two queued ascents, three times in a row
- **THEN** that ascent counts as refused, the second is sent, and the device's sync goes on

### Requirement: A queued write shows at once and is marked until confirmed

A queued write SHALL show its result at once on every screen that shows such rows, and SHALL count in that person's counts and statistics. A row a queued create adds, an ascent or a comment, SHALL carry a "Not uploaded yet" mark; an area, block or route with a queued edit SHALL carry it in place of its last-edited time, and an ascent with a queued edit on its row; a queued emoji SHALL show as held, and a queued inbox mark as read, without one. Once the server's copy reaches the device, it SHALL replace the queued one without a gap and any mark SHALL go.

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

### Requirement: A row waiting to upload cannot be edited or deleted

A row created by a queued write SHALL NOT be edited or deleted until the server's copy has reached the device. Trying SHALL say it is waiting to upload. A queued emoji is the exception: tapping it again SHALL queue the new state behind the earlier one. A queued comment is the other exception: it SHALL be possible to answer it and delete it with Undo, each queued behind its create. An area, block, route or ascent with a queued edit SHALL be possible to edit again, the new edit queued behind the earlier one.

#### Scenario: An ascent not uploaded yet

- **WHEN** a climber looks at an ascent that has not uploaded yet
- **THEN** it offers no edit, delete or link to its own page, and says it is waiting to upload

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

### Requirement: A form waits briefly for the server when online

When a queueable write is made from a form while the device is online, the form SHALL wait up to about 10 seconds for the server's answer and SHALL show a refusal on the form as for any other write. Offline, or when no answer arrives in time, the form SHALL finish and say that the write is saved on this device and will upload once online.

#### Scenario: A refusal while online

- **WHEN** a climber online logs an ascent on a route that was deleted a moment earlier
- **THEN** the form shows the refusal and keeps the typed values

#### Scenario: Offline

- **WHEN** a climber logs an ascent offline
- **THEN** the form finishes at once and says the ascent is saved on this device and will upload once online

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

A region admin removing another member's comment SHALL NOT be queued in a PowerSync build. Offline it SHALL be refused as offline, as any write that is not queueable.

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

A row a queued write creates SHALL get its id on the device: a random id the device makes for that row (its device id), never a server number. Later writes, queued or not, SHALL be able to name the row by that id before and after it uploads, and the server SHALL apply them to the row the create made. A write naming a device id that has no row on the server SHALL be refused as not found.

#### Scenario: Answering before the upload

- **WHEN** a member comments offline, answers that comment, and comes back online
- **THEN** the server holds the answer under the comment the first write made

#### Scenario: Deleting after the upload

- **WHEN** a member's offline comment has uploaded and they delete it from a tab that still names it by its device id
- **THEN** the comment is deleted on the server

#### Scenario: An id the server never saw

- **WHEN** a write names a comment by a device id that no row on the server has
- **THEN** it is refused as not found, and nothing is written

### Requirement: A row deleted before its create uploads never reaches the server

When a queued delete removes a row whose queued create was never tried, and no other queued create refers to that row, the device SHALL send neither, nor any queued write that refers to the row, and no one SHALL be notified. A create tried once, answered or not, SHALL be sent with its delete. Undo SHALL bring the row back, also after the decision. Other writes SHALL be sent in order.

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

### Requirement: Writes that depend on a refused create are refused with it

When the server refuses a queued create, every later queued write that names the row it would have made, or a row such a refused write would have made, SHALL be refused on the device without being sent. When the server refuses a queued edit of an area, block, route or topo, every later queued edit of that same one SHALL be refused on the device without being sent. They SHALL show under the first refusal as one notice, and dismissing it SHALL dismiss them all. The text such a group offers back SHALL hold every refused comment's text, in the order they were written.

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
