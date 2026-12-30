# Spec Delta

## MODIFIED Requirements

### Requirement: A refused ascent opens from its notice

The notice of a refused new ascent SHALL offer "Open" while its route is on the device, and the notice of a refused edit while its ascent is. Open SHALL show the ascent's form over the current page, filled with the refused values. The notice SHALL be away while the form is open. A notice whose route or ascent is gone, and one of an edit that was refused because the climber may not make it, SHALL NOT offer Open.

#### Scenario: New ascent refused

- **WHEN** an ascent logged offline was refused and the climber presses "Open" on its notice
- **THEN** the form for a new ascent of that route opens with the type, the grade, the rating, the date and the notes that were entered

#### Scenario: Edit refused

- **WHEN** two offline edits of one ascent were refused and the climber presses "Open"
- **THEN** the form for editing that ascent opens with what both edits changed, and every other field as it is on the device

#### Scenario: Route is gone

- **WHEN** the route of the refused ascent was deleted meanwhile
- **THEN** the notice has no "Open", and the notes can still be copied

#### Scenario: Normal new ascent

- **WHEN** a refused ascent of a route is kept and the climber logs another one from the route's page
- **THEN** that form starts empty, and the notice stays
