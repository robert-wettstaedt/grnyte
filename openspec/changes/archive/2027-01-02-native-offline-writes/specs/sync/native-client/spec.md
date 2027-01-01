# Spec Delta

## ADDED Requirements

### Requirement: The native app queues creating, deleting and restoring like the PWA

Creating, deleting and restoring an area, a block or a route SHALL be queueable in the native app, under the same
mutator names and args as in the PWA, and with the same optimistic rows on the device, as `sync/offline-writes`
requires of them.

#### Scenario: An area added without a connection

- **WHEN** the native app queues the creation of an area under an existing area in airplane mode
- **THEN** the new area is on the device at once, marked as waiting, and exists on the server once after the
  connection returns

#### Scenario: An area deleted without a connection

- **WHEN** the native app queues the deletion of an area that has blocks in airplane mode
- **THEN** the area leaves the device at once, and is deleted on the server after the connection returns

#### Scenario: A deleted area restored without a connection

- **WHEN** the native app queues, in airplane mode, the restore of an area that this device deleted within the last
  day and whose deletion has reached the server
- **THEN** the area is back on the device at once, and live on the server after the connection returns
