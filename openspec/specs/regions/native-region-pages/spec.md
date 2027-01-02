# regions/native-region-pages Specification

## Purpose

Shows a person, in the native app, the regions they belong to and who else is in each, from what the device holds.

## Requirements

### Requirement: The settings list the person's regions

The native settings page SHALL show a "Regions" section with one row for each region the person is an active member
of, sorted by name. A row SHALL show the region's name and the person's role in it, and SHALL open that region's page.

#### Scenario: A member of two regions

- **WHEN** a person who is an admin of one region and a user of another opens the settings
- **THEN** the section shows both regions, one with "Admin" and one with "User"

#### Scenario: Offline

- **WHEN** the device has no connection and has synced before
- **THEN** the section shows the same rows

#### Scenario: A region whose row has not arrived

- **WHEN** a membership is on the device and the region it names is not yet
- **THEN** its row shows a grey bar in place of the name, never a loading text or an empty name

### Requirement: The region page shows the region

The region page SHALL show the region's name as its title and in a row, when the region was created, and the name of
its owner. It SHALL show no control to change anything, and no entry to a part that is not built.

#### Scenario: A member opens a region

- **WHEN** a member opens a region's page
- **THEN** it shows the name, "Created" with the time since, and "Owner" with the owner's name

#### Scenario: The person is not a member

- **WHEN** the page is opened for a region the device does not hold, after the sync has finished
- **THEN** it says that the region was not found, and shows no rows

### Requirement: The region page lists the members

The region page SHALL list every active member of the region, sorted by name, with their name and role. The owner's
row SHALL say "Owner" in place of the role. A member who was invited by another SHALL show who invited them, and
nothing when the inviter cannot be named.

#### Scenario: Roles

- **WHEN** a region has an owner, a maintainer and a user
- **THEN** the list shows three rows, with "Owner", "Maintainer" and "User"

### Requirement: The members section says why it has no rows

Until the members and their names have arrived on the device for the first time, the members section SHALL show no
rows. It SHALL show grey bars in place of member rows only while they can still arrive, say that they are not downloaded when the
device is offline, and offer to try again when the read failed. The owner's name SHALL show as soon as the
device holds it, and until then say what the members section says.

#### Scenario: First sync

- **WHEN** on a device's first sync the region has arrived and its members or their names have not yet
- **THEN** the members section shows grey bars in place of rows, not a list with only the reader, and the owner is not called
  deleted

#### Scenario: Offline before the members arrived

- **WHEN** the first sync stopped before the members arrived and the device is offline
- **THEN** the section says that the members are not downloaded, and shows no grey bars

#### Scenario: The read fails

- **WHEN** reading the members fails
- **THEN** the section says so and offers to try again

### Requirement: The member rows follow the device

A member row SHALL show what the device holds now, without the page being opened again, and SHALL be read as one stop
by a screen reader.

#### Scenario: A role changes elsewhere

- **WHEN** an admin changes a member's role in the PWA and the device syncs
- **THEN** the row shows the new role without the page being opened again

#### Scenario: Read by a screen reader

- **WHEN** VoiceOver or TalkBack reads a member's row
- **THEN** it says the name and the role in one stop

### Requirement: A region link in the app's scheme opens the region page

A link to a region in the app's own scheme SHALL open the region's page, with a way back. The app SHALL NOT claim web
links to `/regions`.

#### Scenario: From a closed app

- **WHEN** the app is started by a link in its own scheme to `/regions/<id>`
- **THEN** the region's page shows, and back leads to the Profile tab's pages
