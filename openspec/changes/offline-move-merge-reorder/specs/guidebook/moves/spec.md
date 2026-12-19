# Spec Delta

## MODIFIED Requirements

### Requirement: A moved route leaves its old block's topos

A route moved to another block SHALL no longer be drawn on the old block's topos. The confirmation SHALL say how
many topo lines will be removed, and the move SHALL be refused if the lines it would remove are no longer the ones the
confirmation counted when it arrives, even when their number is the same.

#### Scenario: Route drawn on a topo

- **WHEN** a maintainer moves a route that is drawn on one topo of its block
- **THEN** the confirmation names one topo line to be removed, and after the move the route shows no topo line from the old block anywhere

#### Scenario: A line drawn meanwhile

- **WHEN** someone draws the route on another topo after the confirmation showed one line
- **THEN** the move is refused and the person is asked to review it again

#### Scenario: A line redrawn meanwhile

- **WHEN** someone redraws the route's one line on its topo after the confirmation showed one line
- **THEN** the move is refused, although the count is still one

### Requirement: A move can be undone

After a move the person SHALL be offered Undo while its toast is open. Undo SHALL put every moved entity back under its
previous parent and, for blocks, in its previous slot. A move not yet sent SHALL be taken back without reaching the
server. Once the server has applied it, Undo SHALL stay offered only when the move removed no topo lines.

#### Scenario: Undo a block move

- **WHEN** a maintainer moves block 12 out of slot 3 and taps Undo
- **THEN** block 12 is back in its old sector in slot 3

#### Scenario: Undo before the move was sent

- **WHEN** a maintainer moves a route drawn on one topo offline and taps Undo before the device is online
- **THEN** the route is back on its block with its topo line, and the server never receives the move

#### Scenario: A route move that removed a line

- **WHEN** a maintainer moves a route drawn on one topo online and the server's answer arrives while the toast is open
- **THEN** the toast no longer offers Undo

#### Scenario: Undo while the answer is pending

- **WHEN** a maintainer taps Undo after a block move was sent and before its answer arrived
- **THEN** Undo waits for the answer and then puts the block back

## ADDED Requirements

### Requirement: A move works offline

Moving areas, blocks and routes SHALL work online and offline, also for entities made offline and not uploaded yet.
The moved entities SHALL show under their new parent at once, marked until the server confirms the move, and the move
SHALL be sent once the device can reach the app server.

#### Scenario: Moving routes in airplane mode

- **WHEN** a maintainer moves two routes from block 12 to block 14 in airplane mode
- **THEN** block 14 lists both routes at once and block 12 lists neither, and the server has the move once the device is online

#### Scenario: Moving a block made offline

- **WHEN** a maintainer adds a block offline and moves it to another sector before the device is online
- **THEN** the block is created and then moved on the server, and if its create is refused the move is refused with it

### Requirement: A move is refused when an entity moved first

A move SHALL carry the parent of each entity it moves as the device showed it. The server SHALL refuse the move when
an entity's parent differs from that and from the destination. An entity already under the destination SHALL count as
moved. A refused move SHALL refuse the person's later moves and merges of the same entities with it, unsent.

#### Scenario: Moved by someone else first

- **WHEN** a maintainer moves block 12 from North to South offline and another member moves block 12 to East before the move uploads
- **THEN** the move is refused, block 12 stays in East, and the notice offers to open block 12

#### Scenario: Moved to the same place by someone else

- **WHEN** a maintainer moves block 12 from North to South offline and another member moves it to South first
- **THEN** the move answers as applied and block 12 stays in South

#### Scenario: A rename after a refused move

- **WHEN** a maintainer moves route 7 offline, then renames it, and the move is refused
- **THEN** the rename is still sent and applied

### Requirement: A move applies once

A move SHALL apply once however often and however late it is sent. A move arriving when every entity it names is
already under the destination SHALL answer as applied and record no edit.

#### Scenario: Sent again after its answer was lost

- **WHEN** a block move applied on the server, its answer was lost, and the device sends it again a day later
- **THEN** it answers as applied, and the block's history shows one move
