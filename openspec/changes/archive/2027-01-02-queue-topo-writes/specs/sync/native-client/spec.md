# Spec Delta

## ADDED Requirements

### Requirement: The native app queues the topo writes like the PWA

Saving a topo's lines, reordering the topos of a block and deleting an own topo photo SHALL be queueable in the
native app, under the same mutator names and args as in the PWA, and with the same optimistic rows on the device, as
`sync/offline-writes` requires of them.

#### Scenario: A line drawn without a connection

- **WHEN** the native app queues the save of a new line on a topo in airplane mode
- **THEN** the line is on the device at once, the topo marked as waiting, and the server holds the line after the
  connection returns

#### Scenario: Topos reordered without a connection

- **WHEN** the native app queues a new order of a block's topos in airplane mode
- **THEN** the device shows the topos in that order at once, and the server holds the order after the connection
  returns

#### Scenario: An own topo photo deleted without a connection

- **WHEN** the native app queues the deletion of a topo photo the person uploaded in airplane mode
- **THEN** the photo leaves the device at once with its lines, and the server no longer holds it after the
  connection returns
