# Spec Delta

## ADDED Requirements

### Requirement: Many results do not hold up the search

The time from an answer of the device to its first results on the screen SHALL NOT grow with the number of results beyond those that fill the window.
The other results SHALL follow by themselves, without the visible ones moving, and SHALL NOT be added while the answer to a newer text is awaited.
A list that a person had scrolled and goes back to SHALL have all its results from the start.

#### Scenario: A text with many matches

- **WHEN** a person types a text that 50 routes match
- **THEN** the rows that fill the window SHALL show about as soon as for a text with as many matches as fill it, and the others SHALL be there within about half a second after that

#### Scenario: Typing on

- **WHEN** a person types the next letter while results are still being added
- **THEN** no more rows of the old answer SHALL be added

#### Scenario: Back to the results

- **WHEN** a person scrolled down the results in the sheet, opened a route from there and goes back
- **THEN** the results SHALL show at the same position, with no empty space where rows were
