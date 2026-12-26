## ADDED Requirements

### Requirement: A place that is gone says why

When a place does not exist on a device that holds the map's data, its page SHALL keep its title, which says that it was not
found, and SHALL show below it a notice (`interface/content-notices`) that says why that may be: it was deleted, or the reader
no longer has access to its region. A screen reader SHALL speak the notice once.

#### Scenario: A deleted block

- **WHEN** a reader opens a link to a block that was deleted
- **THEN** the title SHALL read "Block not found", and the notice below it SHALL name both reasons

#### Scenario: The first sync ends with a place open

- **WHEN** the map's data arrives while a link to an existing block is open
- **THEN** the page SHALL show the block, and SHALL NOT say in between that it was not found
