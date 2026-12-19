## MODIFIED Requirements

### Requirement: A refused form keeps what was typed

When the server refuses a form, the form SHALL stay open with every value the person entered, and
SHALL show the reason on the field it concerns, or at the top of the form when it concerns no
single field.

#### Scenario: A duplicate name

- **WHEN** a person renames a route to the name of another route on the same block and saves
- **THEN** the form stays open, the name field shows that the name exists, and every other field
  keeps its value

#### Scenario: Stale lists

- **WHEN** a person adds a tag to a route and saves, after another member removed a different tag from it since the form loaded
- **THEN** the save is not refused, and the route has the added tag and lacks the removed one

#### Scenario: A field changed elsewhere

- **WHEN** a person changes a route's name and saves, after another member changed that name since the form loaded
- **THEN** the form stays open with every typed value, and the name field shows the conflict, and nothing is saved
