## MODIFIED Requirements

### Requirement: A row names a route and how it was climbed

Each row of a card of routes on a climber's profile SHALL show the photo with the route's line, or an icon where there is none, the route's name, a
second line, its community grade as a badge, its community stars, and an icon for how the climber did on it. A tap SHALL open the route's page.
The second line SHALL be where the route lies, unless the list says something else there.

#### Scenario: A list of projects

- **WHEN** a list gives "3 sessions" for a route
- **THEN** the row shows "3 sessions" below the name, and not the place

#### Scenario: A route the climber never logged

- **WHEN** a listed route has no ascent of the climber
- **THEN** its row has no icon for an ascent, and no gap in its stead

#### Scenario: Neither grade nor stars

- **WHEN** a route has no grade and no stars
- **THEN** its row has a grey badge with a dash and three empty stars

#### Scenario: Large text

- **WHEN** the system's text is larger than one and a half times its size
- **THEN** the icon, the badge and the stars stand below the row's words
