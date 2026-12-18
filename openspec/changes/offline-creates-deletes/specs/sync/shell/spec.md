# Spec Delta

## ADDED Requirements

### Requirement: The offline bar says changes are kept on the device

The offline bar SHALL say that changes are saved on the device and upload later. While writes the person made are queued, it SHALL count them. Writes that only mark notifications read SHALL NOT count.

#### Scenario: Offline with nothing queued

- **WHEN** the device goes offline with no queued writes
- **THEN** the bar says "You're offline. Changes are saved on this device and upload later."

#### Scenario: Offline with writes queued

- **WHEN** a maintainer has made 4 changes offline
- **THEN** the bar says "You're offline. 4 changes are saved on this device."

### Requirement: A browser tab that is not installed is warned to come back

When the app runs in a browser tab, not installed to the home screen, the offline bar SHALL add, while writes are queued, that the person should open the app again within a week, or install it, so the changes are not lost, with an Install action where the browser offers one.

#### Scenario: Safari tab with writes queued

- **WHEN** a maintainer adds blocks offline in a Safari tab that is not installed
- **THEN** the bar adds "Open grnyte again within a week, or install it, so they aren't lost."

#### Scenario: Installed app

- **WHEN** the same happens in the installed app
- **THEN** the bar shows no such warning

### Requirement: A long upload shows its progress

While a device uploads at least 3 queued writes, the sync pill SHALL say how many of them have been sent, and SHALL go once the queue is empty.

#### Scenario: Back online with a sector

- **WHEN** a device comes online with 40 queued writes
- **THEN** the pill says "Uploading 1 of 40 changes", counts up as each is answered, and goes when the last is answered

#### Scenario: A single write

- **WHEN** a device comes online with 1 queued write
- **THEN** no upload pill shows
