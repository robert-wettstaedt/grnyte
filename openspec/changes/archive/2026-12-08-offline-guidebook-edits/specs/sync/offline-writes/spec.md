# Spec Delta

## MODIFIED Requirements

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
