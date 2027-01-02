## MODIFIED Requirements

### Requirement: A move can be undone

After a move the person SHALL be offered Undo while its toast is open. Undo SHALL put every moved entity back under its
previous parent and, for blocks, in its previous slot. A move not yet sent SHALL be taken back without reaching the
server. Once the server has applied it and removed topo lines, Undo SHALL move nothing back and SHALL say
that the lines are gone.

#### Scenario: Undo a block move

- **WHEN** a maintainer moves block 12 out of slot 3 and taps Undo
- **THEN** block 12 is back in its old sector in slot 3

#### Scenario: Undo before the move was sent

- **WHEN** a maintainer moves a route drawn on one topo offline and taps Undo before the device is online
- **THEN** the route is back on its block with its topo line, and the server never receives the move

#### Scenario: A route move that removed a line

- **WHEN** a maintainer moves a route drawn on one topo online and the server's answer arrives before they tap Undo
- **THEN** the route stays on its new block, and a message says that its lines were already removed

#### Scenario: Undo while the answer is pending

- **WHEN** a maintainer taps Undo after a block move was sent and before its answer arrived
- **THEN** Undo waits for the answer and then puts the block back

### Requirement: A destination is opened before it is confirmed

Tapping a place in the picker SHALL open it and SHALL NOT move anything. An opened sector SHALL list its blocks and
an opened block its routes, read-only, so the person sees what is already there. A search result SHALL open its place
rather than move there. Places that neither
take what moves nor lead to one that does SHALL be shown dimmed, with a reason where their type does not say why, except rows that only
show what an opened place holds. The
native app SHALL give every one a reason.

#### Scenario: Opening a sector before moving a block into it

- **WHEN** a maintainer moving a block taps sector South
- **THEN** South opens and lists its blocks, and nothing has moved

#### Scenario: Opening a search result

- **WHEN** a maintainer searches the picker and taps a result
- **THEN** that place opens with its location shown, and nothing moves until they confirm
