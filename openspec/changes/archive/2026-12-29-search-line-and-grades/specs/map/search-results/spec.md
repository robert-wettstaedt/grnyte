## ADDED Requirements

### Requirement: The words below the results grow with them

The line that says how many more results there are, and the line that says the guidebook is still arriving, SHALL stop growing
with the system's text size at the same factor as the names in the rows.

#### Scenario: The largest text

- **WHEN** a person with the system's largest text size scrolls to the end of more than 50 results
- **THEN** the line below SHALL not be larger than the names above it

### Requirement: A list opens with its grades

A list of results that opens while the app already knows the grades and the person's scale SHALL show each route's grade in its
first frame. A scale chosen in the settings SHALL show in the next list without a restart.

#### Scenario: Tapping the field over open results

- **WHEN** results with routes are open in the sheet, and the person taps the search field
- **THEN** the list for typing SHALL show each route's grade together with its name and stars

#### Scenario: Another scale

- **WHEN** a person changes the scale in the settings and goes back to the results
- **THEN** the grades SHALL read in the new scale
