## MODIFIED Requirements

### Requirement: The detail indicator names an active filter

On the web, the detail screen indicator SHALL also be shown while only a filter is active, and SHALL name what
narrows the map: the search text, that filters are on, or both. Its clear control SHALL clear the
search text and the filter together, leaving the detail open.

#### Scenario: Only a filter

- **WHEN** a filter is active, there is no search text, and the reader opens a block's detail
- **THEN** the indicator SHALL be shown and SHALL say that filters are on

#### Scenario: Search and filter

- **WHEN** both are active on a detail screen
- **THEN** the indicator SHALL name the search text and say that filters are on

#### Scenario: Clearing both

- **WHEN** the reader presses the clear control and then closes the detail
- **THEN** the map SHALL draw every block while the detail is open, and the explore screen SHALL
  show no search text and no filter

#### Scenario: The native app

- **WHEN** a filter is on and the reader of the native app opens a block
- **THEN** no indicator SHALL be shown, and the search row SHALL stay with its filter button marked
