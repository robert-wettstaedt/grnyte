# auth/access-tokens Specification

## Purpose

Decides which Supabase access tokens grnyte and its sync servers accept as a signed-in person, so a
token is trusted only when the project's own signing key produced it and no deployed component holds
a key that could mint one.

## Requirements

### Requirement: A token is accepted only under a configured signing key

The app SHALL accept an access token only when its signature verifies under a key the deployment has
configured: the project's published JWKS for asymmetric tokens (ES256, RS256) and, only while it is
configured, the legacy shared secret for HS256. The token's header SHALL pick between configured keys
and never select a key type its algorithm does not match.

#### Scenario: Asymmetric token from the project

- **WHEN** a request carries an ES256 token signed by a key in the project's JWKS, addressed to `authenticated`, with a `sub` and the `authenticated` role
- **THEN** the request is treated as that person

#### Scenario: Asymmetric token from a foreign key

- **WHEN** a request carries an ES256 token signed by a key that is not in the project's JWKS
- **THEN** the request is treated as signed out

#### Scenario: Header names an algorithm the key does not match

- **WHEN** a token claims RS256 or ES256 in its header but carries an HMAC signature, or claims HS256 and is signed with the JWKS public key used as an HMAC secret
- **THEN** the request is treated as signed out

### Requirement: HS256 is refused once the legacy secret is removed

When the deployment has no legacy secret configured, the app SHALL refuse every HS256 token, whatever
key signed it.

#### Scenario: HS256 after the migration

- **GIVEN** the deployment configures only the JWKS
- **WHEN** a request carries an HS256 token signed with the former legacy secret
- **THEN** the request is treated as signed out

#### Scenario: Both accepted during the migration

- **GIVEN** the deployment configures both the legacy secret and the JWKS
- **WHEN** one request carries an HS256 token signed with the secret and another an ES256 token from the JWKS
- **THEN** both are treated as their person

### Requirement: Claims are checked whatever signed the token

The app SHALL require audience `authenticated`, an `exp`, a non-empty string `sub` and role
`authenticated`, and SHALL refuse a token whose account is still contested (flagged because another
person's unconfirmed sign-up claimed the address), for asymmetric and HS256 tokens alike. An API key presented as a session SHALL never be accepted.

#### Scenario: Service role token signed by the project

- **WHEN** a request carries a correctly signed token with role `service_role`
- **THEN** the request is treated as signed out

#### Scenario: Asymmetric token for a contested account

- **WHEN** a request carries a valid ES256 token whose `app_metadata` marks the sign-up as contested
- **THEN** the request is treated as signed out

### Requirement: No deployed component holds a key that can mint a token

After the migration, no deployed component SHALL be configured with the legacy shared secret. The app
and the PowerSync service SHALL verify asymmetric tokens through the project's JWKS URL.

#### Scenario: Sync servers after the migration

- **WHEN** the environments of the app and PowerSync are listed after the final step
- **THEN** none holds a JWT secret, and PowerSync accepts an ES256 session from the project

### Requirement: Both token kinds are accepted for the whole transition

Every component that verifies tokens SHALL accept both HS256 tokens
under the legacy secret and asymmetric tokens under the JWKS from before the project starts issuing
asymmetric tokens until every HS256 token issued before that has expired, so no person with a live
session loses it at any step. A device that slept past that point recovers by refreshing onto an
asymmetric token.

#### Scenario: Rotation

- **WHEN** the project switches from issuing HS256 to issuing ES256 tokens
- **THEN** a person holding an HS256 token and a person holding a fresh ES256 token both keep browsing and using PowerSync

#### Scenario: Device asleep across the removal of HS256

- **GIVEN** a device whose stored HS256 access token expired while HS256 was being removed, with a live refresh token
- **WHEN** it wakes and syncs
- **THEN** its token is refused, it refreshes onto an ES256 token without signing in again, and sync resumes

### Requirement: An unreachable JWKS ends no session

When the JWKS cannot be fetched, the app SHALL treat the request as anonymous for that request only,
report it as a backend outage rather than a failed sign-in, and keep the person's session cookies.
A token whose key id is absent from a JWKS that was fetched SHALL still be refused as invalid.

#### Scenario: JWKS endpoint down

- **WHEN** a signed-in person loads a page while the JWKS endpoint times out
- **THEN** the page shows the backend-unavailable state instead of sending them to sign in, and their next request after the endpoint recovers is signed in

#### Scenario: Write during a JWKS outage

- **WHEN** a device sends a queued write to the write route while the JWKS cannot be fetched
- **THEN** the route answers unauthorized, the device keeps the write queued and sends it again, and it applies once the JWKS is back

### Requirement: Synced data and writes reach only a verified token

The sync service SHALL send a client no rows unless its token has been verified against the project's keys, and only rows the token's subject may read. The write route SHALL apply no write unless its token has been verified the same way and the session it names is still live.

#### Scenario: Forged token on a new connection

- **WHEN** a client connects to the sync service with a token signed by a key the project does not use
- **THEN** it receives no rows

#### Scenario: Forged write

- **WHEN** a client with a forged token sends a write to the write route
- **THEN** the write is refused and nothing is written

#### Scenario: Revoked session with an unexpired token

- **WHEN** a client sends a write with a token that is still valid for a session that has since been signed out
- **THEN** the write route answers unauthorized and nothing is written
