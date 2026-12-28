# Spec Delta

## ADDED Requirements

### Requirement: A device drops what Zero left in its storage

A device that still holds Zero's local databases SHALL delete them once, at its first start on a release without Zero, signed in or not, and SHALL NOT start a sync engine to do so. A failed delete SHALL be tried again at the next start and SHALL NOT block the app. This SHALL stay in the app until 2027-05-16.

#### Scenario: An installed app that never signed out

- **GIVEN** a device that last ran a Zero build and still holds its local databases
- **WHEN** the member opens the app on the new release
- **THEN** Zero's databases are gone from the device's storage and the app works as before, still signed in

#### Scenario: A device without Zero's databases

- **WHEN** a device that never ran a Zero build opens the app
- **THEN** nothing is deleted and the start is not delayed

#### Scenario: The delete is blocked

- **WHEN** another tab of an old release still holds Zero's database open
- **THEN** the app starts normally and the delete is tried again at the next start

### Requirement: PowerSync alone decides the connection state

The online flag and the status bar SHALL take the sync connection from PowerSync and from no other engine, beside the browser's flag and the reachability probe. A connection short of connected SHALL read as reconnecting, and as offline once it has lasted 10 seconds on a visible page, at a launch too. It SHALL NOT read as a state only a reload leaves, except for the stalled catch-up after a return.

#### Scenario: The sync service goes away

- **WHEN** PowerSync loses its connection and has none for 10 seconds on a visible page
- **THEN** the status bar says the device is offline, and it clears once PowerSync is connected again

#### Scenario: Launched while the sync service is down

- **WHEN** the app opens its database and PowerSync never connects for 10 seconds on a visible page
- **THEN** the status bar says the device is offline

#### Scenario: Signal lost with a connection that has not noticed

- **WHEN** the browser reports offline and PowerSync reports another status on the connection it still holds, with no newer checkpoint
- **THEN** the app stays offline

## REMOVED Requirements

### Requirement: PowerSync alone decides the connection state in its build

**Reason**: Replaced by "PowerSync alone decides the connection state", without the Zero-build and Zero-client scenarios.
**Migration**: None.
