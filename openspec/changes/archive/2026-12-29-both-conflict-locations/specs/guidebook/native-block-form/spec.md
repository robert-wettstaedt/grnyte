# guidebook/native-block-form Delta

## ADDED Requirements

### Requirement: Both locations of a conflict show on the form's map

While a location is in conflict and both versions have one, the form's map SHALL show both, each with the name its version
has on the switch. The version that is chosen SHALL stand out by more than color.

#### Scenario: Two locations

- **WHEN** another member has moved the location meanwhile, and the form offers both versions
- **THEN** the map shows both locations with their names, zoomed so that both are on it

#### Scenario: Very close together

- **WHEN** the two locations are some metres apart, or differ only in the mark as a rough guess
- **THEN** both names can be read

#### Scenario: The other version is chosen

- **WHEN** the member switches to the other version
- **THEN** that location stands out instead, and the map keeps its place and zoom

#### Scenario: Only one version has a location

- **WHEN** the version that is not chosen has no location, or has not arrived on the device
- **THEN** the map shows the chosen location alone, as without a conflict

#### Scenario: Screen reader

- **WHEN** a screen reader reaches the map during a conflict
- **THEN** it says both names, which one is chosen, and how far apart they are
