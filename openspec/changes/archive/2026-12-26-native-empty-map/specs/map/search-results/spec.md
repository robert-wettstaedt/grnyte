## MODIFIED Requirements

### Requirement: The search lists what it finds while typing

While a person types in the map's search field, the app SHALL list the areas, blocks and routes whose name or description
contains the text, ignoring case: areas and blocks from the first letter on, routes from the second. It SHALL read them from the device, so it answers offline, and
SHALL NOT wait for the map. It SHALL keep showing the last answer until the next is there.

#### Scenario: A route's name

- **WHEN** a person types part of a route's name
- **THEN** the list SHALL hold that route with its grade, its rating, its area and its block

#### Scenario: An umlaut

- **WHEN** a person types "übung" and an area is called "Übungswand"
- **THEN** the list SHALL hold that area

#### Scenario: Nothing found

- **WHEN** the guidebook has arrived on the device and nothing contains the text
- **THEN** the list SHALL show a notice (`interface/content-notices`) that says so, names the text and gives a hint

#### Scenario: Typing on without a match

- **WHEN** nothing contains the text, and the person types another letter that has no match either
- **THEN** the notice SHALL stay where it is without a gap, and its words SHALL change to the new text

### Requirement: The list says what it is doing

Without recent searches the list SHALL show a notice (`interface/content-notices`) that says so
and says what can be searched, and SHALL show nothing until it is known that there are none. An answer that takes longer than 300 ms SHALL show that
it is on its way. On Android the filter's button SHALL not show in the field while a search is typed, because the list does
not follow the filter.

#### Scenario: No recent searches

- **WHEN** a person focuses the field and has no recent searches
- **THEN** the list SHALL read "No recent searches" and "Search areas, blocks and routes by name"

#### Scenario: A slow answer

- **WHEN** a person types a letter and the answer takes longer than 300 ms
- **THEN** a progress indicator SHALL show until the answer is there, and the last answer SHALL stay below it
