# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Synced data reaches only a verified token

**Reason**: Replaced by "Synced data and writes reach only a verified token". The removed scenarios rest on Zero's client groups and its query and mutate endpoints, which are gone.
**Migration**: None.

### Requirement: An unreachable JWKS does not sign anyone out

**Reason**: Replaced by "An unreachable JWKS ends no session", without the two scenarios about zero-cache's query and mutate endpoints, which are removed.
**Migration**: None.

### Requirement: The Zero sync server switches keys at the rotation

**Reason**: The Zero sync server is removed.
**Migration**: None; the rotation finished and PowerSync verifies through the JWKS.
