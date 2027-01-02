## ADDED Requirements

### Requirement: Both apps say a notification with one rule

The PWA and the native app SHALL pick the sentence of a notification, its message and its values, with one shared rule,
so that the same stored notification reads the same in both.

#### Scenario: Each kind of notification

- **WHEN** the native app maps a stored notification of any kind the PWA knows
- **THEN** its sentence has the message and the values the PWA shows for it

### Requirement: The native app reads the inbox and the unread count from the device

The native app SHALL read the member's newest 50 notifications and the unread count, capped at 99, from the
notifications synced to the device, live and offline, by the rules of the PowerSync build. A row SHALL name its region
only for a member of more than one region. A name that is still on its way SHALL wait, and SHALL NOT show as unknown
before every member the device may hold has arrived.

#### Scenario: The inbox offline in the app

- **WHEN** a member whose phone has synced reads the inbox in airplane mode
- **THEN** the read gives their notifications with the area, block, route or ascent each is about, as it did online

#### Scenario: A member of one region

- **WHEN** a member of one region reads the inbox
- **THEN** no row names the region

### Requirement: A kind of notification the app does not know is left out

A notification of a kind the installed app does not know SHALL be left out of the read, and SHALL NOT break it.

#### Scenario: A kind the app does not know yet

- **WHEN** the device holds a notification of a kind that a later version of the server added
- **THEN** the read gives the other notifications, without that one

### Requirement: The native app marks the inbox read through the device queue

The native app SHALL mark the inbox read by the rules of "Marking the inbox read covers what the visit showed",
through the device queue, so that the mark holds offline and reaches the server once the connection is back. Rows that
were unread when the visit showed them SHALL stay marked as new until the visit ends. A visit with nothing unread
SHALL queue nothing. A notification left out of the read for its kind SHALL be marked with the others, also when the read gives nothing else.

#### Scenario: Marking read offline

- **WHEN** a member with unread notifications reads the inbox in airplane mode
- **THEN** the unread count drops at once, and the server has the mark after the connection is back

#### Scenario: Nothing unread

- **WHEN** a member with no unread notification reads the inbox
- **THEN** nothing joins the device queue

#### Scenario: Only a kind the app does not know is unread

- **WHEN** the only unread notification is of a kind the installed app does not know, and the member reads the inbox
- **THEN** it is marked read, and the unread count drops to zero

#### Scenario: New during the visit

- **WHEN** a member reads the inbox with two unread notifications and stays
- **THEN** both stay marked as new for that visit, and are no longer new on the next one

#### Scenario: An empty inbox that fills

- **WHEN** a member reads an inbox that has settled empty, stays, and a notification arrives
- **THEN** it stays unread

### Requirement: The iPhone's app icon badge follows the device's unread count

On iOS the native app SHALL set the app icon's badge to the device's unread count, capped at 99, whenever the count
changes and whenever the app returns to the foreground. It SHALL clear the badge when the count is zero. While the
count is unknown it SHALL leave the badge as it was. On Android the app SHALL NOT set a badge and SHALL NOT remove a
shown notification when the count changes: the launcher's mark follows the shown notifications.

#### Scenario: Reading the last notification

- **WHEN** a member reads their last unread notification in the app on an iPhone
- **THEN** the badge clears

#### Scenario: Back in front

- **WHEN** a push set the badge to three while the app was in the background, and the device holds two unread
  notifications when the member opens the app
- **THEN** the badge shows two

#### Scenario: A shown notification on Android

- **WHEN** a member with a notification in the shade of an Android phone reads the inbox in the app
- **THEN** the notification is still in the shade
