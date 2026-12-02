# Spec Delta

## MODIFIED Requirements

### Requirement: A queued write is kept on the device until it is sent

In a PowerSync build, a write that its mutator marks as queueable SHALL be kept on the device and sent once the device can reach the app server, whether the device was online or offline when the write was made. Closing the app, reloading or restarting the device SHALL NOT lose it. Logging an ascent and tapping an emoji are queueable; every other write keeps the rules of `sync/write-path`.

#### Scenario: An ascent logged in airplane mode

- **WHEN** a climber logs an ascent in airplane mode, closes the app, and opens it again with a connection
- **THEN** the ascent reaches the server and exists there once

#### Scenario: An emoji tapped in airplane mode

- **WHEN** a member taps an emoji on a card in airplane mode, closes the app, and opens it again with a connection
- **THEN** the emoji reaches the server and the card's author is notified once

#### Scenario: A write that is not queueable

- **WHEN** a person edits an ascent while offline
- **THEN** the edit is refused as offline, and nothing is kept for later

### Requirement: A queued write shows at once and is marked until confirmed

A queued write SHALL show its result at once on every screen that shows such rows, and SHALL count in that person's counts and statistics. A row a queued create adds SHALL carry a "Not uploaded yet" mark; a queued emoji SHALL show as held without one. Once the server's copy reaches the device, it SHALL replace the queued one without a gap and any mark SHALL go.

#### Scenario: The route page while offline

- **WHEN** a climber logs an ascent offline and returns to the route
- **THEN** the ascent is in the route's list with the "Not uploaded yet" mark

#### Scenario: Back online

- **WHEN** that ascent is sent and the server's copy arrives
- **THEN** the list shows one ascent, without the mark, and it never disappears in between

#### Scenario: An emoji offline

- **WHEN** a member taps an emoji on a card offline
- **THEN** the chip shows it held, counted and named, with no mark, and stays so when the server's row arrives

### Requirement: A row waiting to upload cannot be edited or deleted

A row created by a queued write SHALL NOT be edited or deleted until the server's copy has reached the device. Trying SHALL say it is waiting to upload. A queued emoji is the exception: tapping it again SHALL queue the new state behind the earlier one.

#### Scenario: An ascent not uploaded yet

- **WHEN** a climber looks at an ascent that has not uploaded yet
- **THEN** it offers no edit, delete or link to its own page, and says it is waiting to upload

#### Scenario: Taking back an emoji offline

- **WHEN** a member taps an emoji offline and taps it again before it uploads
- **THEN** the chip shows it cleared, and once online the server ends with no emoji from them and notifies nobody

## ADDED Requirements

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
