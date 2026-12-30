## ADDED Requirements

### Requirement: The map says that it is being narrowed

From the moment a filter is applied or reset until the map draws what it leaves, the map screen SHALL show that it is
loading. While a sent search or changed places are still being drawn, it SHALL show the same, unless the answer is there
sooner than the pill's delay. It SHALL NOT show this for the map behind a result list that covers it.

#### Scenario: A filter on a large region

- **WHEN** the reader applies or resets a filter and the map takes seconds to follow
- **THEN** the pill SHALL say "Loading…" before the map starts to work, and SHALL leave once the new markers are drawn

#### Scenario: The markers are switched off

- **WHEN** the markers are hidden in the layers sheet and the reader applies a filter
- **THEN** the pill SHALL NOT stay on the screen

## MODIFIED Requirements

### Requirement: A filter counts only once applied

Closing the filter sheet in any way but Apply or Reset SHALL leave the filter as it was. The filter sheet and the filter
button SHALL show the filter last applied or reset, also while the map still draws the one before.

#### Scenario: Leaving without applying

- **WHEN** the reader changes the rating and presses Close or swipes the sheet down
- **THEN** the filter SHALL be unchanged, and the sheet SHALL show the old rating when opened again

#### Scenario: Reset

- **WHEN** a filter is on and the reader presses Reset
- **THEN** the filter SHALL be off and the sheet SHALL close

#### Scenario: Opening the sheet while the map is still busy

- **WHEN** the reader applies a filter and opens the sheet again before the map has followed
- **THEN** the sheet SHALL show the filter just applied, and the filter button SHALL be marked
