# Spec Delta

## MODIFIED Requirements

### Requirement: A queued write is kept on the device until it is sent

In a PowerSync build, a write that its mutator marks as queueable SHALL be kept on the device and sent once the device can reach the app server, whether the device was online or offline when the write was made. Closing the app, reloading or restarting the device SHALL NOT lose it. Logging an ascent, tapping an emoji, marking the inbox read and the feed's seen mark are queueable; every other write keeps the rules of `sync/write-path`.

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

#### Scenario: A write that is not queueable

- **WHEN** a person edits an ascent while offline
- **THEN** the edit is refused as offline, and nothing is kept for later

### Requirement: A queued write shows at once and is marked until confirmed

A queued write SHALL show its result at once on every screen that shows such rows, and SHALL count in that person's counts and statistics. A row a queued create adds SHALL carry a "Not uploaded yet" mark; a queued emoji SHALL show as held, and a queued inbox mark as read, without one. Once the server's copy reaches the device, it SHALL replace the queued one without a gap and any mark SHALL go.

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

## ADDED Requirements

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
