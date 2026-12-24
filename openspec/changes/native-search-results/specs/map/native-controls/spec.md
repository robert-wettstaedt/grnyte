## MODIFIED Requirements

### Requirement: The row leaves for an open place unless something narrows the map

When a place opens and neither search text nor a filter is active, the row SHALL slide out of view. It SHALL stay while
either is active, the field has the focus, or the native app's search list is open, and SHALL slide back when the place
closes. With reduced motion on, it SHALL come and go without sliding. Opening a place SHALL close the keyboard and keep the
search text.

#### Scenario: Nothing narrows the map

- **WHEN** the reader taps a block with no search text and no filter
- **THEN** the row SHALL slide away, and it SHALL slide back when the block is closed

#### Scenario: A search is active

- **WHEN** the reader taps a block while the search text is "Egg"
- **THEN** the keyboard SHALL close, and the row SHALL stay and still show "Egg"

#### Scenario: Clearing while a place is open

- **WHEN** a place is open, no filter is on, and the reader clears the search text
- **THEN** the row SHALL stay while the field has the focus or the search list is open, and slide away once neither
  holds, and the place SHALL stay open
