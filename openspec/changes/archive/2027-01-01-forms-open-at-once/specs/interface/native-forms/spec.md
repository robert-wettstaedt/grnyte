# Spec Delta

## ADDED Requirements

### Requirement: A form without its row holds no values

An edit form whose row has not been read SHALL hold no values and SHALL NOT save. Once the row is there it SHALL hold
the row's values.

#### Scenario: A form without its row

- **WHEN** an edit form is opened before its row is read
- **THEN** it holds no values and nothing can be saved, and once the row is there it holds the row's values
