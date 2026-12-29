# logbook/own-profile Specification Delta

## ADDED Requirements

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
