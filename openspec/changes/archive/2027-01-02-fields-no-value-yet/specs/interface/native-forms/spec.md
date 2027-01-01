# Spec Delta

## ADDED Requirements

### Requirement: A field without its value yet invites nothing

A field of an edit form whose row has not been read SHALL show its label and no value, prompt or invitation to add one,
and SHALL NOT take a change. Once the row is there it SHALL show the row's value. A form SHALL NOT save before its row is there.

#### Scenario: A grade that is not read yet

- **WHEN** a route's edit form draws its grade before the route is read
- **THEN** the grade's row shows its label without "Add", and a tap opens no sheet

#### Scenario: The value arrives

- **WHEN** the route is read after its name field was drawn
- **THEN** the field shows the route's name and can be typed in

#### Scenario: A form without its row

- **WHEN** an edit form is opened before its row is read
- **THEN** it holds no values and nothing can be saved, and once the row is there it holds the row's values
