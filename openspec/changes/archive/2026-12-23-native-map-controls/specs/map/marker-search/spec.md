## MODIFIED Requirements

### Requirement: A detail screen shows when search narrows the map

On the web, while a detail screen is open over the map and search text is active, the map SHALL show a
quiet indicator naming the search text. It SHALL NOT be shown with no search text, nor on the explore or
search screens, where the search bar itself is visible. Syncing status SHALL NOT replace it, but
the map reporting that it is still loading SHALL take its place until loading ends.
The native app SHALL show no indicator: its search row stays instead
(`map/native-controls`).

#### Scenario: Indicator on a detail screen

- **WHEN** the reader opens a block's detail while search text is active
- **THEN** the map SHALL show an indicator containing that text

#### Scenario: No indicator without a search

- **WHEN** the reader opens a block's detail with no search text
- **THEN** no indicator SHALL be shown

#### Scenario: The map still loading comes first

- **WHEN** search text is active, a block's detail is open, and the map has not finished loading
- **THEN** the map SHALL say it is loading, and the indicator SHALL appear once it has loaded

#### Scenario: Syncing does not hide it

- **WHEN** the indicator is shown and part of the guidebook starts syncing
- **THEN** the indicator SHALL remain shown

#### Scenario: The native app

- **WHEN** the reader of the native app opens a block while search text is active
- **THEN** no indicator SHALL be shown, and the search row SHALL stay with that text
