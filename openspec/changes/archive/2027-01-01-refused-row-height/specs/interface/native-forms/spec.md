# Spec Delta

## ADDED Requirements

### Requirement: An error has its room in the row

A field that is refused SHALL have room for what is wrong with it, whether it was in view or not when it was refused, at every text size. A row SHALL have the same height in both cases.

#### Scenario: A number that was scrolled away

- **WHEN** a person scrolls to the end of a form on an iPhone and a save then refuses a number further up
- **THEN** the form scrolls to the number, and its row is as high as when it is refused in view

#### Scenario: Refused again

- **WHEN** the same number is corrected, scrolled away and refused once more
- **THEN** its row has room for the error again
