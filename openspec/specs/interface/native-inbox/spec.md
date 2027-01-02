# interface/native-inbox Specification

## Purpose

Shows a person in the native app what was aimed at them, leads them there from the feed, and offers to turn on
notifications where they look for what they missed.

## Requirements

### Requirement: The inbox lists notifications by day

The native inbox SHALL list the reader's newest 50 notifications, newest first, under a heading for each day ("Today",
"Yesterday", then a date). It SHALL do so without a connection too, from what the device holds.

#### Scenario: Two days

- **WHEN** a reader has two notifications from today and one from yesterday
- **THEN** two rows stand under "Today" and one under "Yesterday"

#### Scenario: Offline

- **WHEN** a reader without a connection opens the inbox
- **THEN** it lists the notifications the device holds

### Requirement: Opening the inbox reads it

Opening the inbox SHALL mark as read what it shows once it has settled, offline too. A notification that arrives later
SHALL stay unread until the next visit. The rows that were unread on arrival SHALL stay marked as
unread until the reader leaves. The counts that lead to the inbox SHALL
follow at once, or on leaving where the inbox could not settle without a connection.

#### Scenario: Three unread

- **WHEN** a reader with three unread notifications opens the inbox and goes back
- **THEN** the three rows were marked as unread while it was open, and the bell has no count afterwards

#### Scenario: One more arrives while reading

- **WHEN** another notification arrives after the inbox settled, and the reader goes back
- **THEN** the bell shows "1", and the next visit reads it

### Requirement: A bell in the feed leads to the inbox

The Feed page's header SHALL have a bell that opens the inbox. It SHALL show the unread count in the system's badge, "99+"
above 99, and no badge at zero or while the count is unknown. A screen reader SHALL hear the page's name and the count.

#### Scenario: Three unread

- **WHEN** a reader has three unread notifications and opens Feed
- **THEN** the bell shows "3", and a screen reader says "Notifications" and "3 unread"

#### Scenario: Nothing unread

- **WHEN** a reader has no unread notification
- **THEN** the bell shows without a badge

### Requirement: The inbox says why it shows no rows

While the inbox is on its way, placeholders shaped like its rows SHALL show, and never a text. An inbox without
notifications SHALL say so, say what lands there, and lead back to the feed. A failed read SHALL show an error notice with
a way to try again. An inbox that never arrived on a device without a connection SHALL say that.

#### Scenario: First sync

- **WHEN** a reader opens the inbox before it has arrived on the device
- **THEN** placeholders for a heading and rows show until the rows take their place

#### Scenario: Nothing yet

- **WHEN** a reader without notifications opens the inbox
- **THEN** it reads "Nothing for you yet" with one sentence on what lands there and a button to the feed

#### Scenario: A failed read

- **WHEN** reading the inbox fails
- **THEN** an error notice with "Try again" stands in place of the rows, and a press reads again

### Requirement: New rows do not move what is being read

A notification that arrives while the inbox shows SHALL appear at the top by itself. A reader who has scrolled down SHALL
keep the rows they look at in place.

#### Scenario: At the top

- **WHEN** a notification arrives while the reader is at the top of the inbox
- **THEN** it fades in above the others

#### Scenario: Further down

- **WHEN** a notification arrives while the reader looks at older rows
- **THEN** those rows stay where they are

### Requirement: The inbox offers notifications once

Above its rows, and above a notice in their place, the inbox SHALL offer to turn on notifications with a sentence on what
will be sent. It SHALL do so only while the system was never asked from the app and the reader has not dismissed the offer on this
phone. Only a press on the offer's button SHALL bring up the system's question. After any answer or a dismissal the offer
SHALL leave, and the rows SHALL move up in its place.

#### Scenario: Never asked

- **WHEN** a reader whose phone was never asked opens the inbox
- **THEN** the offer stands above the rows, and the system asks nothing by itself

#### Scenario: Refused

- **WHEN** the reader presses the button and refuses the system's question
- **THEN** the offer is gone, and does not come back, also where the system would ask a second time

#### Scenario: Dismissed

- **WHEN** the reader presses "Not now"
- **THEN** the offer is gone, and does not come back after a restart of the app

### Requirement: A row opens what it is about

A press on the thing a row is about SHALL open it: an area or a block on the map, a route on its page, an ascent in the
list of its route. A press on the sentence about a ready video SHALL open the video. A press on a sentence that leads to a
page the app does not have yet SHALL say so. A sentence that leads nowhere SHALL be no link.

#### Scenario: The route of a comment

- **WHEN** the reader presses the route below a notification about a comment
- **THEN** the route's page opens over the inbox, and back returns to the inbox

#### Scenario: A ready video

- **WHEN** the reader presses "Your video is ready"
- **THEN** the video opens in the viewer

#### Scenario: A role change

- **WHEN** the reader presses a notification about a role change
- **THEN** nothing happens, and a screen reader does not call it a link

### Requirement: The web's path opens the inbox

The web's path of the inbox, once the app is handed it, SHALL open the native inbox, with the feed behind it, also in the running app.

#### Scenario: From a closed app

- **WHEN** the closed app is opened with `/notifications`
- **THEN** the inbox shows, and back leads to the feed

#### Scenario: In the running app, before the feed was opened

- **WHEN** the app is handed `/notifications` while the map shows and the feed was not opened yet
- **THEN** the inbox shows, and back leads to the feed
