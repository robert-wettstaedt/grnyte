# sync/comment-threads Specification

## Purpose

Defines how a PowerSync device holds and reads an event's comment thread: what it fetches while a thread is open,
how many closed threads it keeps, how fast others' comments arrive, and what a thread shows before its first sync and
offline.

## Requirements

### Requirement: An open thread reads the device

In a PowerSync build, while a member has an event's thread open, the device SHALL hold that thread's comments, replies
and emoji on comments, and the thread SHALL read them from the device. It SHALL show the same comments, replies,
placeholders and emoji, in the same order and pages, as the server's thread over the same data.

#### Scenario: Matches the server

- **WHEN** the same member reads a thread's first page, and the page after "load earlier", on the device and from the server over the same data
- **THEN** both show the same comments, replies and emoji in the same order

#### Scenario: Load earlier

- **WHEN** a member taps "load earlier" in a thread on the device
- **THEN** the comments already shown stay on screen while the older ones are added

#### Scenario: A removed comment with a live reply

- **WHEN** a comment that has a live reply is deleted by its author or removed by an admin
- **THEN** the thread shows its placeholder, naming who removed it, above the reply, and no text of the comment

#### Scenario: A removed comment without replies

- **WHEN** a comment with no live reply is deleted, or its last live reply is deleted
- **THEN** the thread no longer shows it

#### Scenario: A permalink to an older comment

- **WHEN** a member opens an event's page from a notification that names a comment older than the first page
- **THEN** the thread grows its window until the comment shows and lights it up, as it does today

#### Scenario: Not a member

- **WHEN** a signed-in user who is not a reading member of the event's region opens its thread
- **THEN** the device receives none of its rows

### Requirement: Others' comments show within a second

In a PowerSync build, a comment, reply or deletion by another member SHALL show in an open thread within one second
of the server accepting it, without a reload or a write of the reader's own.

#### Scenario: A comment from another member

- **WHEN** a member has an event's thread open and another member of the region posts a comment on it
- **THEN** the comment shows in the open thread within one second of the poster's write being accepted, measured on the local stack as the median of three runs

#### Scenario: A deletion from another member

- **WHEN** another member deletes their comment in a thread a member has open
- **THEN** the thread shows the change within one second

### Requirement: Closed threads stay on the device for a while, within a cap

A closed thread SHALL stay on the device for one hour after it was last open, and a device SHALL keep at most 20
closed threads; opening a further thread SHALL drop the thread closed longest ago. The cap SHALL hold across tabs and
reloads.

#### Scenario: Reopened within the hour

- **WHEN** a member closes a thread and opens it again half an hour later, offline
- **THEN** it shows the comments it held when it was last synced

#### Scenario: The 21st thread

- **WHEN** a member has opened and closed 20 threads within the hour and opens another
- **THEN** the device holds the new thread and no longer holds the one closed longest ago

#### Scenario: Many reloads

- **WHEN** a member opens threads across several tabs and reloads within the hour
- **THEN** the device never holds more than 20 closed threads besides those open

### Requirement: A thread before its first sync

In a PowerSync build, a thread the device has not synced yet SHALL show its loading skeleton while online until its
rows and their authors have synced, and SHALL never show "no comments yet" before then.

#### Scenario: First open online

- **WHEN** a member opens a thread for the first time on this device, online
- **THEN** it shows the loading skeleton, then its comments, with no empty state in between

#### Scenario: Another thread already synced

- **WHEN** a member opens a second thread while a first one is already synced
- **THEN** the second shows the loading skeleton until its own rows have synced

### Requirement: A thread offline

Offline in a PowerSync build, a thread the device holds SHALL show its rows as of their last sync. A thread the device
does not hold SHALL show "no comments yet" when the event's synced comment count is 0, and the "Not downloaded"
notice when it is above 0. A thread whose event the device does not hold SHALL show the offline state. The member's
own comments waiting to upload SHALL show in every one of these but the last, and replace "no comments yet".

#### Scenario: A held thread

- **WHEN** a member opens, in airplane mode, a thread they opened online within the hour
- **THEN** it shows its comments

#### Scenario: Never opened, no comments

- **WHEN** a member opens, in airplane mode, the comment sheet of a feed card whose count is 0
- **THEN** it shows "no comments yet"

#### Scenario: Never opened, no comments, one posted offline

- **WHEN** a member posts a comment, in airplane mode, on a feed card whose count is 0
- **THEN** the sheet shows that comment with its "Not uploaded yet" mark, not "no comments yet"

#### Scenario: Never opened, with comments

- **WHEN** a member opens, in airplane mode, the comment sheet of a feed card with three comments they never opened
- **THEN** it shows the "Not downloaded" notice, and the button still shows the count

#### Scenario: An event not on the device

- **WHEN** a member opens, in airplane mode, the page of an old event the device does not hold
- **THEN** the thread shows the offline state, not an empty thread, and offers no composer

### Requirement: Posting offline in a thread not on the device

Offline in a PowerSync build, a member SHALL be able to comment in a thread the device does not hold, while the device holds its event. The thread SHALL keep its "Not downloaded" notice and show the member's own queued comments below it, with their mark. The card's comment count SHALL change only once the server's copy arrives. Once online, the thread SHALL sync and the member's comments SHALL take their place among the others.

#### Scenario: Commenting on a card never opened

- **WHEN** a member opens, in airplane mode, the comment sheet of a card with three comments they never opened, and posts a comment
- **THEN** the sheet shows the "Not downloaded" notice with the new comment below it, marked "Not uploaded yet", and the button still shows three

#### Scenario: Back online

- **WHEN** that member comes back online with the sheet open
- **THEN** the notice goes, the four comments show in order, the new one without its mark, and the button shows four
