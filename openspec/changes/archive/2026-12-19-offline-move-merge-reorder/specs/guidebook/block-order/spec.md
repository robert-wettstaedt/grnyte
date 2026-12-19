# Spec Delta

## MODIFIED Requirements

### Requirement: Ids a save cannot place are ignored

A save that does not carry the order it was made from SHALL ignore a block it names twice after the first time, and any
block that is deleted or belongs to another area, and SHALL place the rest as if those ids were never sent.

#### Scenario: Duplicate and foreign ids

- **WHEN** North holds A, B, C, D and a save that does not carry the order it was made from names D, D, a block of another area, and A
- **THEN** North reads D, B, C, A, and the other area is untouched

## ADDED Requirements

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
