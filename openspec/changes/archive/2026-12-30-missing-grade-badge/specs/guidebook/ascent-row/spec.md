## MODIFIED Requirements

### Requirement: A logbook row leads with the route

In a list of one climber's ascents, a row SHALL show how the ascent went as an icon in the type's colour, the route's name, the
area and block it lies in, the route's grade and stars, the first two lines of the note and the photos. It SHALL show
neither the climber nor the day.

#### Scenario: The route has no grade

- **WHEN** a route has neither a grade nor stars
- **THEN** its row SHALL show the name, the place and a grey badge with a dash, and nothing in place of the stars
