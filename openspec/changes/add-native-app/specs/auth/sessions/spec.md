## ADDED Requirements

### Requirement: Ending a session stops pushes to its device

When a session ends for any reason, grnyte SHALL stop sending push notifications to the app installation that registered under that session, without waiting for the device to act.

#### Scenario: Sign out other devices

- **WHEN** a person presses "Sign out other devices" on the web
- **THEN** their phones signed in to the app receive no further pushes until they sign in again

#### Scenario: Password change

- **WHEN** a person changes their password and their other devices are signed out
- **THEN** those devices receive no further pushes
