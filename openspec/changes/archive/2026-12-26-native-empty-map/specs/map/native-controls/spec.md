## ADDED Requirements

### Requirement: A search of the first ascensionists without a match says so

When no first ascensionist's name contains the searched text, the page SHALL show a notice (`interface/content-notices`) in
place of the list that names the text. A screen reader SHALL speak it once the typing has rested.

#### Scenario: Nobody of that name

- **WHEN** a reader searches the first ascensionists for "xyz" and nobody's name contains it
- **THEN** the page SHALL read "No results for “xyz”" with a hint, and emptying the field SHALL show the list again
