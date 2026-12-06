# sync/device-data Specification

## Purpose

Defines what a signed-in device holds of the region's events, its own notifications and the comment threads it
opens, so feed, inbox and comments can be answered on the device, and nothing outside that boundary reaches it.

## Requirements

### Requirement: A device holds each member region's newest feed events

For each region the account is an active member of, a device SHALL hold the newest 100 events of each category
(ascents, other edits) that the unfiltered feed would show, with their changes and their emoji reactions on the
event. The set SHALL count only feed-visible events: of a bulk import, only the event the feed shows. A new event
SHALL reach the device at once; other rows SHALL leave or re-enter within 10 seconds (an hour after a guidebook
import or an account deletion).

#### Scenario: A new event pushes the oldest out

- **GIVEN** a region whose ascent category holds 100 events on a member's device
- **WHEN** a member logs another ascent
- **THEN** the device holds the new event at once, and within 10 seconds the previously oldest ascent event, its
  changes and its emoji leave the device

#### Scenario: A deleted event lets the next one back in

- **WHEN** one of the newest 100 events of a category is deleted
- **THEN** the device holds the 101st newest event of that category in its place

#### Scenario: Concurrent writes keep the window exact

- **WHEN** two members add events to the same region and category at the same moment
- **THEN** neither write waits on the other, and within 10 seconds exactly the newest 100 of that category are held

#### Scenario: Several events in one write

- **WHEN** one write adds two events to a full category
- **THEN** both of the previously oldest leave the device

#### Scenario: A refloated event enters

- **WHEN** an older event is moved to the top of the feed by rewriting its time
- **THEN** the device holds it in the window, and the event it displaced leaves

#### Scenario: A bulk import counts once

- **WHEN** a bulk import adds many events to a region
- **THEN** the window counts the one event the feed shows for the import

### Requirement: Keeping the held set current never holds up a user's write

A write by a user SHALL never fail or be cancelled because of the work that keeps the held events, changes and
emoji current, whatever other writes run at the same time. It SHALL wait on that work for less than one second. A
pending re-check of a whole region, or a bulk import or account deletion, SHALL NOT delay the 10-second updates that
another user's write causes. The bulk writes themselves converge within an hour.

#### Scenario: Writes that touch the same events at once

- **WHEN** an emoji swap, an event delete, a merge or an account deletion runs at the same time as a new event in
  the same region
- **THEN** every write commits and none is cancelled for a deadlock. Within 10 seconds the held set is exact for
  every write but the account deletion, and within an hour for that too

### Requirement: A device holds the newest event of every area, block and route

For each area, block and route in a member region, a device SHALL hold, within 10 seconds of a write (within an hour
for a guidebook import or an account deletion), the event an
entity's log would list first,
including an event that names the entity only through its changes, together with that event's changes.

#### Scenario: A reorder names a block

- **WHEN** a member reorders the blocks of an area
- **THEN** each moved block's newest held event is that reorder

#### Scenario: The newest event is deleted

- **WHEN** an entity's newest event is deleted
- **THEN** the device holds the entity's next newest event instead

#### Scenario: Merged routes

- **WHEN** a route is merged into another and its events are repointed
- **THEN** the kept route's newest held event accounts for the repointed events

#### Scenario: Matches the server's answer

- **WHEN** an entity's log is read on the server, newest first, limit 1
- **THEN** that event is the one the device holds as the entity's newest

### Requirement: A device holds the account's own readable notifications

A device SHALL hold every notification addressed to the signed-in account in a region it is an active member of,
plus those of a kind that outlives membership, except the kinds that exist only to queue a push. It SHALL hold no
other account's notifications.

#### Scenario: Another member's notifications stay off

- **GIVEN** two members of the same region, each with notifications
- **WHEN** either device syncs
- **THEN** it holds only its own account's notifications

#### Scenario: A left region's notification

- **WHEN** a member leaves a region
- **THEN** their notifications of that region leave the device, except the kinds that outlive membership

### Requirement: A device holds a comment thread only while it asks for one

A device SHALL hold the comments, replies and live emoji of one event only while it has asked for that event's
thread, and for a short while after, and only if the event is in a region the account is an active member of. A
withdrawn emoji SHALL NOT reach it.

#### Scenario: A non-member asks for a thread

- **WHEN** an account asks for the thread of an event in a region it is no active member of
- **THEN** the device receives no row of that thread

#### Scenario: A member opens a thread

- **WHEN** a member asks for the thread of an event in their region
- **THEN** the device receives every comment, reply and live emoji of that event, and no emoji someone withdrew

#### Scenario: A removed comment carries nothing

- **WHEN** a thread holds a comment removed by an admin or deleted by its author
- **THEN** the row on the device carries neither its words nor its author

### Requirement: Nothing of a region reaches a device that is no active member

A device SHALL receive no event, change, emoji or comment of a region the account is no active member of, or whose
role there may not read the region, and a contested signup SHALL receive none at all.

#### Scenario: A membership whose role may not read the region

- **WHEN** an account holds an active membership whose role is not granted reading the region
- **THEN** its device holds none of that region's events, changes, emoji or comments

#### Scenario: Membership is deactivated

- **WHEN** a member's membership is deactivated
- **THEN** that region's events, changes and emoji leave the device

#### Scenario: Contested signup

- **WHEN** a contested signup's device syncs
- **THEN** it holds no event, change, reaction or notification
