# native-controls Delta

## ADDED Requirements

### Requirement: The search list ends with the system's search

When the system ends the search of the map and leaves its field empty, the native app SHALL close the search list and show
the tab bar again, also where iOS 27 does not report the X beside the field. While the search list covers the map, a visible control SHALL lead out of it.

#### Scenario: The X with an empty field

- **WHEN** the reader opens the search on an iPhone, types nothing and taps the X beside the field
- **THEN** the search list SHALL close, and the map and the tab bar SHALL be shown

#### Scenario: The X after a drag

- **WHEN** the reader drags the search list, which closes the keyboard
- **THEN** the X SHALL stay, and one tap on it SHALL end the search
