# Spec Delta

## Purpose

Records a maintainer's saved block order for an area in the area's and the moved blocks' history, so readers and
subscribers learn the guidebook order changed.

## ADDED Requirements

### Requirement: Saving a new block order records one area edit

Saving the reorder page for an area SHALL record one `update` event on that area when at least one block's position
changed. The event SHALL carry one change per moved block, naming that block and holding its position before and
after. Blocks whose position did not change SHALL get no change, and no block SHALL get an event of its own.

#### Scenario: Drag and save

- **WHEN** a maintainer moves block C above blocks A and B in sector North and saves
- **THEN** one `update` event on North is recorded, with a change for each of A, B and C naming the block and its old
  and new position

#### Scenario: Sort by distance

- **WHEN** a maintainer sorts North's blocks by distance and saves, and the order differs from the stored one
- **THEN** the same kind of event is recorded as for a manual drag, with the same headline

### Requirement: A save that moves nothing records nothing

A save whose resulting order equals the stored order SHALL record no event and SHALL notify no one. This covers an
empty submit, a submit naming only stale or foreign blocks, and a submit of the current order.

#### Scenario: Unchanged order

- **WHEN** a maintainer opens the reorder page for North and saves without moving anything
- **THEN** no event is recorded

#### Scenario: Only stale ids

- **WHEN** a submit names only blocks that were deleted or belong to another area
- **THEN** the order is unchanged and no event is recorded

### Requirement: Reorders fold with reorders only

A reorder of an area SHALL join an open reorder event of the same area by the same person from the last 15 minutes,
keeping each block's position from before the first save and taking the latest. A block back at its starting
position SHALL drop out of the event; when none is left, the event SHALL be removed unless someone reacted to or
commented on it. A reorder SHALL NOT join any other event, including a rename of the area or the area's creation.

#### Scenario: Two saves in a row

- **WHEN** a maintainer reorders North, then reorders it again 5 minutes later
- **THEN** North's log shows one reorder event whose changes run from the original positions to the latest

#### Scenario: Reorder undone

- **WHEN** a maintainer reorders North and, within 15 minutes, saves the original order again
- **THEN** no reorder event remains in North's log

#### Scenario: Block added between two reorders

- **WHEN** a maintainer reorders North, adds a block, and within 15 minutes moves the reordered blocks back
- **THEN** no reorder event remains, and the added block is recorded by its own event

#### Scenario: Rename then reorder

- **WHEN** a maintainer renames North and reorders its blocks within 15 minutes
- **THEN** the rename and the reorder are two events, and the reorder event's own sentence reads as a reorder
- **AND** where the feed groups the two into one burst card, it reads like any burst of mixed edits

### Requirement: A reorder is seen where the area and its blocks are

A reorder event SHALL appear in the feed, in the area's log, and in the log of each block it moved. It SHALL reach
members with guidebook-edit notifications on, like other edits to an area. The person who reordered SHALL NOT be
notified of their own edit.

#### Scenario: Moved block's log

- **WHEN** a reader opens block C's page after C was moved in a reorder of North
- **THEN** C's log lists the reorder event

#### Scenario: Subscriber is told

- **WHEN** a maintainer reorders North and another member of the region has guidebook-edit notifications on
- **THEN** that member's notifications include the reorder, and the maintainer's own do not

### Requirement: The headline names the area and shows no positions

A reorder event SHALL read "{actor} reordered the blocks in {area}" ("You reordered the blocks in {area}" for the
actor), and "{actor} hat die Blöcke in {area} neu sortiert" / "Du hast die Blöcke in {area} neu sortiert" in German,
however many blocks moved. It SHALL show no positions or block list.

#### Scenario: Several blocks moved

- **WHEN** a reader opens the feed after another member moved three blocks in North
- **THEN** the card reads "<member> reordered the blocks in North" and lists no positions

#### Scenario: Tab loaded before the deploy

- **WHEN** a tab running the previous build renders a reorder event
- **THEN** it shows a generic edit headline and no positions

### Requirement: Only the reorder page records a block order change

Creating, restoring, moving or merging blocks, and merging areas, SHALL keep their own events and SHALL NOT record
reorder changes, even though they change block order. Reorders saved before this change SHALL NOT be backfilled.

#### Scenario: Adding a block

- **WHEN** a maintainer adds a block to North
- **THEN** North's log shows the block being added and no reorder event
