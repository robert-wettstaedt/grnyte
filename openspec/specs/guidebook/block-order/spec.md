# block-order Specification

## Purpose

Lets region maintainers put the blocks of an area in the order a climber passes them, by hand or by distance, and
records each saved order in the area's and the moved blocks' history, so readers and subscribers learn the guidebook
order changed.

## Requirements

### Requirement: Only guidebook editors reorder an area's blocks

Reordering an area's blocks SHALL require permission to edit the guidebook of the area's region. A reader without it
SHALL see the reorder page refuse with a way back to the area, and a save from them SHALL change nothing. A deleted
area SHALL answer as not found.

#### Scenario: Member without edit rights

- **WHEN** a region member who may not edit the guidebook opens North's reorder page
- **THEN** the page offers no list to reorder and links back to North

#### Scenario: Save refused

- **WHEN** a save for North arrives from someone without edit permission in North's region
- **THEN** it is refused and every block keeps its slot

### Requirement: A save renumbers the whole area without gaps

Saving SHALL give the submitted blocks the slots those same blocks held, in the submitted order, and SHALL leave every
block the submit did not name on its own slot. Afterwards the area's blocks SHALL be numbered from the first slot
without gaps or duplicates.

#### Scenario: Full reorder

- **WHEN** North holds A, B, C, D and a maintainer saves D, C, B, A
- **THEN** North reads D, C, B, A, numbered without gaps

#### Scenario: Partial submit

- **WHEN** North holds A, B, C, D and a save names only C and B, in that order
- **THEN** North reads A, C, B, D: A and D keep their slots

### Requirement: Ids a save cannot place are ignored

A save that does not carry the order it was made from SHALL ignore a block it names twice after the first time, and any
block that is deleted or belongs to another area, and SHALL place the rest as if those ids were never sent.

#### Scenario: Duplicate and foreign ids

- **WHEN** North holds A, B, C, D and a save that does not carry the order it was made from names D, D, a block of another area, and A
- **THEN** North reads D, B, C, A, and the other area is untouched

### Requirement: Blocks sharing a slot keep a fixed order

Where two blocks hold the same slot, the reorder page and the save SHALL both put the one created first ahead, so the
order a reader saw is the order a save keeps. Saving without moving anything SHALL keep that order and close the gap.

#### Scenario: Shared slot repaired

- **WHEN** blocks C and D of North share a slot, D created first, and a maintainer saves without moving anything
- **THEN** North reads D before C, numbered without gaps

### Requirement: Sort by distance proposes the walking order

"Sort by distance" SHALL order the list by distance from the area's parking location, or, without one, from the
centre of the area's located blocks. Blocks without a location SHALL go last, keeping their current order among
themselves. Sorting SHALL only change the list on the page; nothing is stored until the maintainer saves. With no
parking location and no located block, sorting SHALL leave the list as it is.

#### Scenario: No parking location

- **WHEN** North has no parking location, three blocks with locations and one without, and a maintainer sorts by
  distance
- **THEN** the three located blocks are ordered by distance from their centre and the unlocated block is last

#### Scenario: Sort, then leave

- **WHEN** a maintainer sorts North by distance and leaves the page without saving
- **THEN** North's stored order is unchanged and no event is recorded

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

### Requirement: A block order works offline

Saving an area's block order SHALL work online and offline. The new order SHALL show at once in the area's block list
and SHALL be sent once the device can reach the app server. The save SHALL carry the order the area's blocks had on the
device when the person first rearranged them, with blocks that reached or left the device since added or dropped, and
no order change that reached the device since.

#### Scenario: Ordering blocks in airplane mode

- **WHEN** a maintainer puts North's blocks in walking order in airplane mode and saves
- **THEN** North's block list shows the new order at once, and the server has it once the save has uploaded

### Requirement: A block order is refused when the area's blocks changed first

The server SHALL refuse a save whose area's blocks, or their order, differ from the order the save carries. The
refusal's notice SHALL offer to open the area's reorder page with the current order.

#### Scenario: A block added while the reorder waited

- **WHEN** a maintainer reorders North offline and another member adds a block to North before the save uploads
- **THEN** the save is refused, North keeps the other member's order with the new block, and opening the notice shows North's reorder page with that order

#### Scenario: Refused while online

- **WHEN** a maintainer saves North's order online after another member moved a block out of North, before that move reached the maintainer's device
- **THEN** the save is refused on the page and the page shows North's current order

#### Scenario: A block that arrived while the page was open

- **WHEN** another member adds a block to North, it reaches the maintainer's device while North's reorder page is open, and the maintainer saves
- **THEN** the save includes the new block where the page showed it and is applied

#### Scenario: Another order that arrived while the page was open

- **WHEN** a maintainer has rearranged North's blocks on the reorder page, another member's new order for North reaches the maintainer's device, and the maintainer saves
- **THEN** the save is refused and the page shows North's current order

### Requirement: A block order applies once

A save SHALL apply once however often and however late it is sent. A save arriving when the area's blocks are already
in the order it asks for SHALL answer as applied and record no edit.

#### Scenario: Sent again after its answer was lost

- **WHEN** a save of North's order applied on the server, its answer was lost, and the device sends it again an hour later
- **THEN** it answers as applied and North's history shows one reorder
