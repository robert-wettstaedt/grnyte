# Spec Delta

## ADDED Requirements

### Requirement: A route's row on a topo for a screen reader

The row of a route on a topo SHALL be one button that says the number of its line, its name, how the reader did on it, if they
logged it, and its grade in words, in this order.

#### Scenario: A flashed route

- **WHEN** a screen reader reaches the row of line 2, Karma, 8A, which the reader flashed
- **THEN** it says "2. Karma, Flashed, 8A"

#### Scenario: A route the reader never logged

- **WHEN** the reader has no ascent of that route
- **THEN** it says "2. Karma, 8A"
