## MODIFIED Requirements

### Requirement: Signing out removes the account's data from the device

Signing out in the native app SHALL end that device's session at the authentication service and no other device's, then remove the account's local database and stored session. No row of the account SHALL remain readable on the device afterwards. Without a connection the device's data SHALL be removed all the same. An answer about the ended session that arrives later SHALL NOT remove anything of the next account's.

#### Scenario: Another account signs in next

- **WHEN** one account signs out and another signs in on the same device
- **THEN** the second account sees none of the first account's data

#### Scenario: Signed in elsewhere too

- **WHEN** a person signs out in the native app while signed in to the PWA on a laptop
- **THEN** the laptop stays signed in

#### Scenario: A renewal from before the sign-out is refused late

- **WHEN** one account signs out while its token renewal is still unanswered, and the renewal is refused just as another account signs in
- **THEN** the second account stays signed in and keeps its database
