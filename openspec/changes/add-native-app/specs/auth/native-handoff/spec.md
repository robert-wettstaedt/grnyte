## MODIFIED Requirements

### Requirement: The app registers its PKCE challenge when it starts

An app-started browser flow SHALL begin with the app sending grnyte's app API a PKCE code challenge with method `S256`, the provider, the flow's purpose (sign-in, link or confirm) and its return channel (`ios` or `android`). grnyte SHALL refuse any other method, a missing challenge or a return channel outside its allowlist, store the challenge with a server-held transaction for 10 minutes, set no cookie, and answer with the provider URL to open. PKCE SHALL be required on both platforms.

#### Scenario: Plain challenge method

- **WHEN** the app starts a flow with challenge method `plain`
- **THEN** the start is refused and no transaction is stored

#### Scenario: Unknown return channel

- **WHEN** the app starts a flow naming a return channel grnyte does not know
- **THEN** the start is refused and no transaction is stored

#### Scenario: Valid start

- **WHEN** the app starts a Google sign-in with an S256 challenge
- **THEN** it receives a Google URL to open in the system browser

### Requirement: The browser returns to the app with a one-time code

A successful return SHALL redirect the browser to the flow's return with a one-time code of at least 128 bits of randomness: on iOS grnyte's https return address `/app-return`, on Android `<appId>:/auth`, where `<appId>` is the app ID the flow started with, `rocks.grnyte` unless the start named another configured app ID. A start naming an app ID grnyte is not configured for SHALL be refused. grnyte SHALL store only a hash of the code, and the code SHALL expire 60 seconds after it is issued. The provider's verified answer held until the exchange SHALL be stored only encrypted, in a table no client can query.

#### Scenario: Successful provider return on iOS

- **WHEN** the person approves a sign-in started by the iOS app
- **THEN** the browser is sent to `https://<grnyte>/app-return?code=` and the app's auth session closes

#### Scenario: Successful provider return on Android

- **WHEN** the person approves a sign-in started by the Android app
- **THEN** the browser is sent to `rocks.grnyte:/auth?code=` and the app's auth session closes

#### Scenario: Development app on a developer's stack

- **WHEN** the development app starts a sign-in on Android against a stack configured for `rocks.grnyte.dev`
- **THEN** the browser is sent to `rocks.grnyte.dev:/auth?code=`

#### Scenario: Unknown app ID

- **WHEN** a start names `rocks.grnyte.dev` and prod is configured for `rocks.grnyte` only
- **THEN** the start is refused

#### Scenario: Code redeemed after 61 seconds

- **WHEN** the app redeems a code 61 seconds after it was issued
- **THEN** the exchange is refused and no session is issued

## ADDED Requirements

### Requirement: A confirm flow produces a confirmation, never a session

A flow started with the confirm purpose SHALL require a signed-in caller, an action and a target of that action's shape, and Apple as the provider. Its browser return SHALL only hand the app a one-time code. Redeeming that code with its verifier and the starting session's token SHALL produce only a re-authentication confirmation for that account, session, action and target, checked as a web Apple confirmation is, and SHALL NOT sign anyone in or change any identity.

#### Scenario: Return without redemption

- **WHEN** a confirm flow returns from Apple but the app never redeems its code
- **THEN** nothing is confirmed

#### Scenario: Confirm without a session

- **WHEN** the app starts a confirm flow without a signed-in caller
- **THEN** the start is refused and no transaction is stored

#### Scenario: Redeeming a confirm code

- **WHEN** the app redeems the one-time code of a completed confirm flow with its verifier
- **THEN** the screen's action is confirmed for 5 minutes and no new session is issued

#### Scenario: Confirm flow returns in another session

- **WHEN** a confirm flow started in one session is redeemed with another session's token
- **THEN** nothing is confirmed

### Requirement: A confirm flow for deletion or removing Apple revokes Apple's authorization

When a confirm flow is for deleting the account or removing Apple, grnyte SHALL revoke its authorization at Apple when the code is redeemed and the Apple ID matches the account, using the token Apple issued for that sign-in. That token SHALL be held only sealed on the flow and removed when the code is redeemed or the flow is swept. A failed revocation SHALL be recorded and SHALL NOT stop the confirmation.

#### Scenario: Revocation fails

- **WHEN** Apple does not answer the revocation for an Android account deletion confirmed through the browser
- **THEN** the confirmation still counts, the failure is recorded, and the deletion mail does not claim a revocation
