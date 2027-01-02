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
holds, under the title "Recent sessions" and a heading for each day, in the order given there. It SHALL show the six latest days that hold an ascent.
When there are more, a last row SHALL lead to the page with all of them. It SHALL say how many ascents the person has, and only once the whole
logbook has arrived on the device: until then it SHALL show no number. The list SHALL NOT grow in place. The
numbers and the ascents SHALL scroll as one page. The days and the ascents SHALL equal those of the web profile for the same account.

#### Scenario: Two days of climbing

- **WHEN** a person with three ascents today and one last month opens their profile
- **THEN** the three stand under "Today" and the one under its date

#### Scenario: More days

- **WHEN** a person with 20 ascents on eight days opens their profile
- **THEN** it shows six of the days and below them the row "Show all 20"

#### Scenario: The first sync is running

- **WHEN** seven days have arrived and the logbook is not whole yet
- **THEN** the row says "Show all" without a number

#### Scenario: Six days

- **WHEN** a person has climbed on six days
- **THEN** no such row shows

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

### Requirement: The sessions have a page with all of them

"Show all" below the sessions SHALL open a page titled "Sessions" that says how many ascents there are and lists every day that holds an ascent,
newest first, each under its heading. A row there SHALL do what it does on the profile: open and close in place, lead to its route and its
photos, edit and delete. The page SHALL draw only the rows in reach.

#### Scenario: Show all

- **WHEN** a climber with 200 ascents on 66 days presses "Show all 200"
- **THEN** a page titled "Sessions" says "200 ascents" and starts with the latest day

#### Scenario: Back keeps the place

- **WHEN** a climber scrolls to a day of last year, opens an ascent's edit form and goes back
- **THEN** the list stands where it was, and the row is still open

#### Scenario: Delete

- **WHEN** a climber deletes the only ascent of a day on the page
- **THEN** the row and the day's heading go, the days below close up, and the count says one less

#### Scenario: Opened by a link

- **WHEN** the closed app is opened at the page
- **THEN** the page shows, and the way back leads to the profile

### Requirement: The page of all sessions says why no days show

While the logbook is on its way and no day is there, the page SHALL show placeholder rows and never a text that says so. With no ascent at all it
SHALL say "No ascents yet" with the way to the map. A logbook that is not downloaded or cannot be read SHALL show the notice for that, below the title
"Sessions", with "Retry" where a new read can help. Days that are there SHALL show whatever else is missing, but the number of ascents SHALL show only once the whole logbook has arrived. While it
is on its way a placeholder SHALL stand in its place, and when it cannot come the page SHALL show no number.

#### Scenario: Still loading

- **WHEN** the page opens before the logbook is read
- **THEN** placeholder rows show, and the days take their place without a fade

#### Scenario: A part has arrived

- **WHEN** the page opens while twelve of 66 days have arrived
- **THEN** the twelve days show, and a placeholder stands where the number of ascents will be

#### Scenario: Offline with a part

- **WHEN** the page opens offline on a device that holds twelve of 66 days
- **THEN** the twelve days show without a number of ascents, and nothing pulses

#### Scenario: Cannot be read

- **WHEN** the read of the logbook fails
- **THEN** the page says so below "Sessions" and offers "Retry"

### Requirement: The page of all sessions moves only what changes

A row that opens or closes SHALL stay where it is, and the rows below SHALL slide with the app's spring. A row that goes SHALL fade out and one that
arrives SHALL fade in, while the others slide to their places. With reduced motion all of this SHALL happen at once.

#### Scenario: A row opens

- **WHEN** a climber taps an ascent with a note in the middle of the screen
- **THEN** it opens where it is and the rows below slide down

#### Scenario: Reduced motion

- **WHEN** reduced motion is on and a row opens
- **THEN** the rows below stand at their new places at once
