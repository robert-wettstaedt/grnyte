# Spec Delta

## MODIFIED Requirements

### Requirement: A read the device does not hold is answered by the app server

In a build that runs PowerSync, a read with no synced copy on the device SHALL be answered by the app server, with the rows, in the shape, that the sync engine's query for that read gives the same caller, less any row that row-level security refuses that caller.

#### Scenario: The "last edited" line

- **WHEN** a member opens the log behind a route's "last edited" line in a PowerSync build
- **THEN** the log is read from the app server, and reads as it does in a Zero build

#### Scenario: The feed

- **WHEN** a member loads older feed entries past the held window in a PowerSync build, and in a Zero build over the same data
- **THEN** both show the same cards
