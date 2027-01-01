# Spec Delta

## ADDED Requirements

### Requirement: The native app queues moving, merging, the block order and a block's location like the PWA

Moving and merging an area, a block or a route, reordering the blocks of an area and setting a block's location SHALL be
queueable in the native app, under the same mutator names and args as in the PWA, and with the same optimistic rows
on the device, as `sync/offline-writes` requires of them.

#### Scenario: A block moved without a connection

- **WHEN** the native app queues the move of a block into another sector in airplane mode
- **THEN** the block is last in that sector on the device at once, marked as waiting, and is in that sector on the
  server after the connection returns

#### Scenario: Two blocks merged without a connection

- **WHEN** the native app queues the merge of one block into another in the same sector in airplane mode
- **THEN** the source block leaves the device at once and the survivor holds its routes, and the server holds the
  same after the connection returns
