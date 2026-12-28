## ADDED Requirements

### Requirement: Rows and ground follow the glass

Where iOS draws the sheet of a place as glass, the cards SHALL be a light tint on it, and where iOS draws the sheet solid they SHALL
stand in the color of a card on the ground of a grouped page. Both SHALL change together, while the sheet is pulled, where the system
turns the glass solid.

#### Scenario: Pulled up slowly

- **WHEN** a reader pulls the sheet from half height up and holds it above the height where the glass turns solid
- **THEN** the ground is grey and the cards are white in light mode, before the reader lets go

#### Scenario: Pulled down slowly

- **WHEN** a reader pulls the sheet from full height down and holds it below that height
- **THEN** the sheet is glass and the cards are the tint, before the reader lets go

#### Scenario: Pulled up from its lowest height

- **WHEN** a reader pulls the sheet from its lowest height past that height without letting go
- **THEN** the ground and the cards change as from half height

#### Scenario: Back at full height

- **WHEN** a reader opens a page from the sheet at full height and comes back
- **THEN** the ground is grey and the cards are white from the start

#### Scenario: Search results

- **WHEN** the sheet holds search results, whose rows have no card
- **THEN** the ground stays the system's own at every height
