# logbook/own-profile Specification

## Purpose

Shows a signed-in person who they are and what they have done in the native app, and never shows a number as known
before it is.

## Requirements

### Requirement: The Profile tab shows the person and their numbers

The native app's Profile tab SHALL show the signed-in person's avatar, their username, and three numbers: sends, hardest grade and contributions. Sends SHALL count each route once if the person has any ascent on it other than an attempt. The hardest grade SHALL be the highest community grade among those routes, in the person's grade scale. The numbers SHALL equal those of the web profile for the same account.

#### Scenario: A route climbed several times

- **WHEN** a person has an attempt, a redpoint and a repeat on one route
- **THEN** the route counts as one send

#### Scenario: Only attempts

- **WHEN** a person has only attempts on a hard route
- **THEN** the route changes neither the sends nor the hardest grade

#### Scenario: An ascent logged offline

- **WHEN** a person without a connection logs a send on a route they had not sent
- **THEN** the sends go up by one at once

### Requirement: A number that is not known is never shown as zero

While a number is on its way, the profile SHALL show a placeholder in its place. When it cannot be known, the profile SHALL show a dash, which a screen reader hears as not available. Zero SHALL show only when the person's ascents have arrived on the device and hold no send.

#### Scenario: Offline after an earlier sync

- **WHEN** a person opens their profile without a connection, on a device that has synced before
- **THEN** sends and the hardest grade show, and contributions show a dash

#### Scenario: Offline before the first full sync

- **WHEN** the connection is lost before the person's ascents have arrived
- **THEN** all three numbers show a dash

#### Scenario: The connection returns

- **WHEN** contributions show a dash and the connection returns while the profile is open
- **THEN** the number appears without the person doing anything

#### Scenario: Nothing logged yet

- **WHEN** a new person with a synced device opens their profile
- **THEN** sends show 0 and the hardest grade shows a dash

### Requirement: The profile fits every window and text size

The avatar SHALL stand above the name and the numbers, and beside them in a window of compact height. No name, label or number SHALL be cut off at the largest text size.

#### Scenario: A phone in landscape

- **WHEN** a person turns their phone to landscape
- **THEN** the avatar stands beside the name and the numbers

#### Scenario: The largest text

- **WHEN** the system text size is the largest and the three numbers no longer fit side by side
- **THEN** they stand below each other, each whole

### Requirement: The Profile tab lists the person's own ascents

Below the numbers the native app's Profile tab SHALL list the signed-in person's own ascents that `logbook/own-ascents`
holds, under the title "Recent sessions" and a heading for each day, in the order given there. It SHALL start with the six latest days that hold an ascent, and
offer six more for as long as there are any. The numbers and the ascents SHALL scroll as one page. The days and the ascents
SHALL equal those of the web profile for the same account.

#### Scenario: Two days of climbing

- **WHEN** a person with three ascents today and one last month opens their profile
- **THEN** the three stand under "Today" and the one under its date

#### Scenario: More days

- **WHEN** a person has climbed on eight days and asks for more
- **THEN** the last two days join the six, and nothing offers more

#### Scenario: Logged offline

- **WHEN** a person without a connection logs an ascent for today and opens their profile
- **THEN** it stands first under "Today", marked as waiting to upload

#### Scenario: The upload finishes

- **WHEN** the server's copy of a waiting ascent arrives while the list shows
- **THEN** the mark leaves, and the row keeps its place and stays open if it was

### Requirement: A row of the profile leads on

An ascent on the profile SHALL open and close in place without moving the row that was tapped, and any number SHALL be open
at once. The name of its route SHALL lead to the route's page, a photo to the viewer, and Delete SHALL ask first and name
that ascent's own route. The viewer SHALL page through the photos of all of the person's ascents, newest first, also those of days
that do not show yet.

#### Scenario: Photos of another day

- **WHEN** a person opens the last photo of a day and swipes on
- **THEN** the next older photo of their logbook follows, whichever day it belongs to

#### Scenario: Opening a second row

- **WHEN** a person opens a row above one that is already open
- **THEN** both are open and the tapped one has not moved

#### Scenario: Back from the route

- **WHEN** a person follows a route's name and goes back
- **THEN** the profile stands where they left it

### Requirement: The profile says why no ascents show

While the ascents may still come, the profile SHALL show placeholders for them. When the person has logged nothing it SHALL say so
and lead to Explore. When the ascents are not on the device and there is no connection it SHALL say that, and after a failed
read it SHALL offer to try again. The name and the numbers SHALL stay above each of these.

#### Scenario: A new person

- **WHEN** a person who has logged nothing opens their profile on a synced device
- **THEN** it invites them to log their first ascent, and the button leads to Explore

#### Scenario: Offline before the first full sync

- **WHEN** the connection is lost before the ascents have arrived
- **THEN** the profile says that they are not downloaded, and does not say that there are none

### Requirement: Rows that show never give way to placeholders

Once ascents show, the profile SHALL NOT take them away while it reads again or when the first full sync ends. Ascents that come
or go SHALL leave the numbers above them in place.

#### Scenario: The first full sync ends

- **WHEN** an ascent logged offline shows and the older ones arrive
- **THEN** they join it in their order, and no placeholder shows in between

#### Scenario: An ascent arrives from another device

- **WHEN** an ascent for today arrives while the numbers show
- **THEN** it appears below them, and the numbers stay where they are
