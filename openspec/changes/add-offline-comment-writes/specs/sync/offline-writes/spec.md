# Spec Delta

## MODIFIED Requirements

### Requirement: A queued write is kept on the device until it is sent

In a PowerSync build, a write that its mutator marks as queueable SHALL be kept on the device and sent once the device can reach the app server, whether the device was online or offline when the write was made. Closing the app, reloading or restarting the device SHALL NOT lose it. Logging an ascent, tapping an emoji, marking the inbox read, the feed's seen mark and one's own comment writes are queueable; every other write keeps the rules of `sync/write-path`.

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

#### Scenario: A write that is not queueable

- **WHEN** a person edits an ascent while offline
- **THEN** the edit is refused as offline, and nothing is kept for later

### Requirement: A queued write shows at once and is marked until confirmed

A queued write SHALL show its result at once on every screen that shows such rows, and SHALL count in that person's counts and statistics. A row a queued create adds, an ascent or a comment, SHALL carry a "Not uploaded yet" mark; a queued emoji SHALL show as held, and a queued inbox mark as read, without one. Once the server's copy reaches the device, it SHALL replace the queued one without a gap and any mark SHALL go.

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

### Requirement: A row waiting to upload cannot be edited or deleted

A row created by a queued write SHALL NOT be edited or deleted until the server's copy has reached the device. Trying SHALL say it is waiting to upload. A queued emoji is the exception: tapping it again SHALL queue the new state behind the earlier one. A queued comment is the other exception: it SHALL be possible to answer it and delete it with Undo, each queued behind its create.

#### Scenario: An ascent not uploaded yet

- **WHEN** a climber looks at an ascent that has not uploaded yet
- **THEN** it offers no edit, delete or link to its own page, and says it is waiting to upload

#### Scenario: Taking back an emoji offline

- **WHEN** a member taps an emoji offline and taps it again before it uploads
- **THEN** the chip shows it cleared, and once online the server ends with no emoji from them and notifies nobody

#### Scenario: Answering a comment not uploaded yet

- **WHEN** a member comments offline and answers their own comment before it uploads
- **THEN** both show at once, the answer under the comment, and once online both reach the server with the answer under the comment

## ADDED Requirements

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

When the server refuses a queued create, every later queued write that names the row it would have made, or a row such a refused write would have made, SHALL be refused on the device without being sent. They SHALL show under the create's refusal as one notice, and dismissing it SHALL dismiss them all. The text such a group offers back SHALL hold every refused comment's text, in the order they were written.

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
