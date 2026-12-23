# interface/app-updates Specification

## Purpose

What a native build tells its user when the server's app versions are ahead of it, and what happens to writes made on an outdated build until the app is updated.

## Requirements

### Requirement: A build below the optional version offers the update

A native build whose version is below the synced optional version, and not below the required one, SHALL show a notice offering the update that the person can dismiss. The app SHALL stay fully usable behind it. A dismissed notice SHALL NOT return until the app is opened again.

#### Scenario: Optional version raised

- **WHEN** the optional version is raised above a running build's version and the change reaches the device
- **THEN** the build shows the update notice, and dismissing it returns the person to where they were

#### Scenario: Build at the optional version

- **WHEN** a build's version equals the optional version
- **THEN** no notice shows

### Requirement: A build below the required version is held until updated

A native build whose version is below the required version SHALL show a notice that cannot be dismissed and covers the app, whether it learns this from the synced versions or from a refused request. The notice SHALL offer signing out, which follows `sync/native-client`, and nothing else of the app. The notice SHALL lift without reinstalling once the build is no longer below the required version.

#### Scenario: Required version raised while the app is open

- **WHEN** the required version is raised above a running build's version and the change reaches the device
- **THEN** the build shows the blocking notice and no screen behind it can be used

#### Scenario: Signing out of a held build

- **WHEN** a person on a held build with one ascent queued chooses to sign out from the notice
- **THEN** they are asked about the unsent change before anything is removed

#### Scenario: A write refused as outdated

- **WHEN** a build sends a queued write and the server answers that an update is required
- **THEN** the build shows the blocking notice until the app is closed, even if the versions on the device have not arrived or still say the build is current

#### Scenario: Required version lowered again

- **WHEN** the required version is lowered to a held build's version and the build is opened again
- **THEN** the blocking notice is gone and the app is usable

### Requirement: Writes made on an outdated build are kept, not lost

A write the server refused because the build is outdated SHALL stay queued on the device, unchanged, and SHALL be sent when the app starts or returns to the foreground on a build the server accepts. Updating the app SHALL NOT discard it.

#### Scenario: An ascent queued before a forced update

- **WHEN** a climber logs an ascent on a build below the required version, then updates the app and opens it
- **THEN** the ascent reaches the server and exists there once

#### Scenario: Held build released by the server

- **WHEN** the required version is lowered while a build holds a refused write, and the build is opened again
- **THEN** the held write reaches the server

### Requirement: Every build can take a signed update later

A native build SHALL ask grnyte for an over-the-air update on every start and SHALL run the code it was built with
until it has a newer update signed with grnyte's key. A start SHALL NOT wait for the answer. While no update is
published, grnyte SHALL answer every build that there is none.

#### Scenario: Nothing published

- **WHEN** a build starts and grnyte answers that there is no update
- **THEN** the build runs the code it was built with and reports no error

#### Scenario: No network

- **WHEN** a build starts without a network, or grnyte does not answer
- **THEN** it opens as fast as it does with one

#### Scenario: An answer nobody signed

- **WHEN** the answer to the check carries content without a valid signature of grnyte's key
- **THEN** the build ignores it and runs the code it has
