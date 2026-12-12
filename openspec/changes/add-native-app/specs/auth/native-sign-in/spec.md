## MODIFIED Requirements

### Requirement: Confirm with Apple works natively on iOS for every re-auth action

For an account with a linked Apple identity, every re-authentication in the iOS app SHALL offer "Confirm with Apple" beside the code field; on Android it is offered through the browser handoff instead. grnyte SHALL issue a nonce only for a valid action with a target of that action's shape. A native Apple sign-in SHALL count only when its nonce is the one grnyte issued for this account, session, action and target within the last 5 minutes and its subject equals the account's linked Apple identity.

#### Scenario: Apple-linked deletion on Android

- **WHEN** a person with an Apple-linked account deletes it from the Android app after confirming with the mailed code
- **THEN** the account is deleted, and the skipped Apple revocation is recorded

#### Scenario: Malformed target

- **WHEN** the app asks for an Apple confirmation of removing a provider with a target that is not a bare provider name, or of an unknown action
- **THEN** no nonce is issued and nothing is stored

#### Scenario: Matching Apple account

- **WHEN** the person confirms deletion with the Apple ID linked to their account, using the nonce issued for that deletion
- **THEN** the deletion is confirmed as a code would confirm it

#### Scenario: Another Apple ID

- **WHEN** someone holding the session confirms with an Apple ID that is not the one linked to the account
- **THEN** nothing is confirmed and the attempt is recorded in the auth event log

#### Scenario: Nonce issued for another target

- **WHEN** an Apple sign-in made with the nonce issued for deleting region A is presented to confirm deleting region B
- **THEN** nothing is confirmed

#### Scenario: Nonce reused

- **WHEN** the same Apple confirmation is presented twice
- **THEN** the second is refused

#### Scenario: Old token

- **WHEN** an Apple confirmation is presented 6 minutes after its nonce was issued
- **THEN** nothing is confirmed

## ADDED Requirements

### Requirement: Confirm with Apple works through the browser on Android

For an account with a linked Apple identity, every re-authentication in the Android app SHALL offer "Confirm with Apple" beside the code field, completed at Apple in the system browser through the app handoff. A confirmation made this way SHALL be bound and checked as the web's Apple confirmation is, and SHALL be the same confirmation a correct code produces.

#### Scenario: Deleting a region on Android with Apple

- **WHEN** an Apple-linked region owner chooses "Confirm with Apple" in the Android app and approves at Apple
- **THEN** they return to the app's deletion screen confirmed, no code is mailed, and the deletion proceeds when they submit within 5 minutes

#### Scenario: Apple-linked deletion on Android with Apple

- **WHEN** an Apple-linked person confirms account deletion with Apple in the Android app and deletes the account
- **THEN** the account is deleted, grnyte no longer appears as connected in their Apple ID settings, and the deletion mail says Apple access was revoked

#### Scenario: No Apple identity

- **WHEN** a person with only a password opens a re-authentication screen in the Android app
- **THEN** only the mailed code is offered
