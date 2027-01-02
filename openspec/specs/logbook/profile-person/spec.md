# logbook/profile-person Specification

## Purpose

TBD - created by archiving change native-climber-page. Update Purpose after archive.

## Requirements

### Requirement: A climber's page in the native app

The native app SHALL show the profile of a person by id on a page pushed over the page it is opened from, with the
sections of the own profile read for that person from the device. Only the contributions are asked from the server.

#### Scenario: Opened from an ascent's row

- **WHEN** the reader presses the climber in an ascent's row
- **THEN** that person's page opens in the same tab, and back leads to the row

#### Scenario: Opened from the feed

- **WHEN** the reader presses the person of a feed entry, or an entry about a person
- **THEN** that person's page opens in the feed's tab

#### Scenario: Opened from a mention in Explore

- **WHEN** the reader taps a mention of a person in a place's description in Explore
- **THEN** the sheet leaves and that person's page opens in Explore's tab

#### Scenario: Opened by a link

- **WHEN** the app is opened with `/users/<id>`
- **THEN** the page shows with a way back to the tab's first page

#### Scenario: Offline

- **WHEN** the device has no connection and the person's region is synced
- **THEN** name, sends, hardest grade, projects and days show, and the contributions say that they are unavailable

#### Scenario: Oneself

- **WHEN** the reader presses their own name
- **THEN** the same pushed page opens, with edit and delete on their ascents and without settings

#### Scenario: The rows of a project

- **WHEN** the person's projects show, in a section or on a "Show all" page
- **THEN** each row shows how that person did on the route, not the reader

### Requirement: States of a climber's page

The page and its "Show all" pages SHALL say why content is missing, never show a loading text, and never show the
reader's data in the person's place.

#### Scenario: Still reading

- **WHEN** the person's row has not been read, or there is no row yet and the members have not arrived while online
- **THEN** the page shows the placeholders of the header and the days, a "Show all" page shows placeholder rows under
  its title, and neither shows a list of the reader's

#### Scenario: Not on the device

- **WHEN** the members have arrived and there is no person with that id
- **THEN** a notice says that the person was not found and that only climbers of shared regions show, under the
  page's own title

#### Scenario: Offline before the members arrived

- **WHEN** the device is offline and the members have never arrived
- **THEN** a notice says that this is not downloaded yet

#### Scenario: A failed read of the person

- **WHEN** the read of the person fails
- **THEN** a notice says so and offers "Retry"

#### Scenario: A failed logbook

- **WHEN** the person is read and the read of the logbook fails
- **THEN** the header shows, and a notice says "Recent sessions didn't load" with "Retry"

#### Scenario: No ascents

- **WHEN** the person has no ascent on the device
- **THEN** the header shows, and a notice says that no climbs are logged yet, without a button

#### Scenario: A "Show all" page without projects

- **WHEN** a "Show all" page of another person has no project
- **THEN** its notice does not address the reader as "you"

### Requirement: Only the owner's actions are the owner's

The page SHALL offer nothing that changes the other person: no settings, and edit or delete of an ascent only where the
reader's role allows it.

#### Scenario: Another person's ascent

- **WHEN** a reader without the role opens the menu of another person's ascent
- **THEN** it offers neither edit nor delete
