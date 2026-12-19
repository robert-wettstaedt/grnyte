# topo-order Specification

## Purpose

How a block's topos are put in order: who may reorder them, how a reorder made on the device is checked against the
order the person saw, and that it applies once however late it arrives.

## Requirements

### Requirement: A block's topos can be reordered offline

A person who may edit a block's topos SHALL be able to reorder them in the topo editor, online or offline. The new
order SHALL show at once on the device and SHALL be sent once the device can reach the app server.

#### Scenario: Reordering in airplane mode

- **WHEN** a maintainer drags a block's third topo to the front in airplane mode, closes the app, and opens it again with a connection
- **THEN** the block shows that topo first on the device at once, and on the server once the reorder has uploaded

### Requirement: A topo reorder is refused when the block's topos changed first

A topo reorder SHALL carry the order of the block's topos on the device just before the drop. The server SHALL refuse it when the
block's topos, or their order, differ from that when it arrives. A reorder that does not carry it SHALL place the topos
it names first and the rest after them in their current order, as before.

#### Scenario: A topo added meanwhile

- **WHEN** a maintainer reorders a block's topos offline and another member adds a topo to that block before the reorder uploads
- **THEN** the reorder is refused, the notice offers to open the block's topo editor, and the block keeps the other member's order

#### Scenario: Two reorders of the same block

- **WHEN** a maintainer reorders a block's topos offline twice and the first reorder is refused
- **THEN** the second is refused with it without being sent

### Requirement: A topo reorder applies once

A topo reorder SHALL apply once however often and however late it is sent. A reorder arriving when the block's topos
are already in the order it asks for SHALL answer as applied and record nothing.

#### Scenario: Sent again after its answer was lost

- **WHEN** a topo reorder applied on the server but its answer did not reach the device, and the device sends it again a day later
- **THEN** it answers as applied, and the block's history shows one reorder
