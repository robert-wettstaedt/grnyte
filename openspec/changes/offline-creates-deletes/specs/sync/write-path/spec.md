# Spec Delta

## ADDED Requirements

### Requirement: The write route counts requests per account

The write route SHALL limit requests by the account its verified access token names, at 1000 per 15 minutes, and SHALL NOT count them against the IP budget of other routes. A request whose token does not verify SHALL count against its IP. A request over the limit SHALL be answered as rate-limited, and the device SHALL send it again later without counting it as a failure.

#### Scenario: A long upload

- **WHEN** a device uploads 600 queued writes within 15 minutes
- **THEN** every write is applied, and the same IP can still load pages

#### Scenario: Two accounts behind one IP

- **WHEN** two members on the same hut wifi each upload 600 writes within 15 minutes
- **THEN** both uploads finish, each counted against its own account

#### Scenario: Over the account's limit

- **WHEN** one account sends its 1001st write within 15 minutes
- **THEN** it is answered as rate-limited, nothing is written, and the device sends it again later without counting it as a failure

#### Scenario: A token that does not verify

- **WHEN** requests to the write route carry tokens that do not verify
- **THEN** they count against the IP's budget, and are refused as unauthenticated
