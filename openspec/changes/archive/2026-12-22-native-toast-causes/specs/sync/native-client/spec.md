## ADDED Requirements

### Requirement: An account's database closes after everything that reads it

The native app SHALL close an account's local database in the reverse order of its start: first the signed-in screens leave, then the account's collections stop, then the database is cleared and closed. Nothing SHALL read or release rows on a closed database, so a sign-out leaves no failing work behind and logs no error. A screen that does not leave SHALL NOT keep the account's data on the device: the clear goes on after a short wait.

#### Scenario: Sign out with a list on screen

- **WHEN** a person signs out while a screen shows rows from a collection
- **THEN** the screen has left and its collection has stopped before the database closes, no error is logged, and nothing retries against the closed database

#### Scenario: Session ended elsewhere with a list on screen

- **WHEN** the session ends from another device while a screen shows rows from a collection
- **THEN** the device is cleared in the same order and no error is logged

#### Scenario: A screen that does not leave

- **WHEN** a person signs out and a reader of a collection stays
- **THEN** the account's database and stored session are removed all the same, and sign-in shows
