## MODIFIED Requirements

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

## ADDED Requirements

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
