# sync/local-inbox Specification

## Purpose

Which inbox and unread-count reads a PowerSync device answers from its own synced notifications, how a device that
never synced behaves, and what marking the inbox read covers.

## Requirements

### Requirement: The inbox and the unread count read the device in a PowerSync build

In a PowerSync build, the inbox SHALL show the member's newest 50 notifications, each with the row it draws, from the
notifications synced to the device, live and offline. The unread count SHALL be counted on the device, capped as in a
Zero build. Over the same data both SHALL match what the server read gives the same member, except that a
notification about a deleted area, block, route or ascent SHALL draw it as deleted.

#### Scenario: The inbox offline

- **WHEN** a member whose device has synced opens the inbox in airplane mode
- **THEN** the inbox shows their notifications with the rows they draw, as it did online

#### Scenario: The bell offline

- **WHEN** a member with three unread notifications starts the app in airplane mode after a sync
- **THEN** the bell shows three unread

#### Scenario: Many unread

- **WHEN** a member has more than 99 unread notifications
- **THEN** the bell and the installed app's badge read "99+" and 99, as in a Zero build

#### Scenario: A removal notice from a region the member left

- **WHEN** a member's post was removed in a region they have since left
- **THEN** the inbox shows the removal notice and opens its statement, without drawing the removed item

#### Scenario: A notification about a deleted route

- **WHEN** a member has a notification about a route that was deleted since
- **THEN** on the device its row shows the route as deleted, with no link, and never a blank or broken row

### Requirement: A device that never synced waits for the inbox

On a device that has not yet synced the member's notifications, the inbox SHALL show that it is arriving until the
notifications and the rows they draw have synced, and the unread count SHALL be unknown, leaving the bell and the
installed app's badge as they were, until the notifications land. It SHALL NOT ask the server instead.

#### Scenario: First start

- **WHEN** a member signs in on a new device and opens the inbox before the notifications have synced
- **THEN** the inbox shows it is arriving, then the notifications, and never an empty inbox in between

### Requirement: Marking the inbox read covers what the visit showed

Opening the inbox SHALL mark read every unread notification up to the newest one the inbox showed, by time, also rows
past the 50 shown, including rows that landed while the inbox was still settling. It SHALL leave unread any
notification that arrived, or came back as unread, after the inbox settled. When the inbox showed no notification,
the visit SHALL mark nothing.

#### Scenario: A notification after the visit

- **WHEN** a member opens the inbox offline in a PowerSync build, a notification for them is created on the server,
  and the device comes back online
- **THEN** the notifications shown are read, and the new one stays unread

#### Scenario: A notification that comes back

- **WHEN** a member reads the inbox offline in a PowerSync build, and before the device is online again someone
  reacts once more to an entry whose notification the member had already read
- **THEN** that notification is unread again once the device has synced, and the push for it is still sent

#### Scenario: Rows landing while the inbox settles

- **WHEN** a member opens the inbox right after starting the app online, and notifications from while the app was
  closed land after the inbox first showed last session's rows
- **THEN** those notifications show as new on that visit and are read on the server too

#### Scenario: An empty visit

- **WHEN** a member opens the inbox on a device that never synced and leaves before the notifications arrive
- **THEN** nothing is marked read, and the count shows the unread notifications once they arrive
