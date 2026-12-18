# Spec Delta

## MODIFIED Requirements

### Requirement: The inbox and the unread count read the device in a PowerSync build

The inbox SHALL show the member's newest 50 notifications, each with the row it draws, from the
notifications synced to the device, live and offline. The unread count SHALL be counted on the device, capped at 99.
Over the same data both SHALL match what the server read gives the same member, except that a
notification about a deleted area, block, route or ascent SHALL draw it as deleted.

#### Scenario: The inbox offline

- **WHEN** a member whose device has synced opens the inbox in airplane mode
- **THEN** the inbox shows their notifications with the rows they draw, as it did online

#### Scenario: The bell offline

- **WHEN** a member with three unread notifications starts the app in airplane mode after a sync
- **THEN** the bell shows three unread

#### Scenario: Many unread

- **WHEN** a member has more than 99 unread notifications
- **THEN** the bell and the installed app's badge read "99+" and 99

#### Scenario: A removal notice from a region the member left

- **WHEN** a member's post was removed in a region they have since left
- **THEN** the inbox shows the removal notice and opens its statement, without drawing the removed item

#### Scenario: A notification about a deleted route

- **WHEN** a member has a notification about a route that was deleted since
- **THEN** on the device its row shows the route as deleted, with no link, and never a blank or broken row
