## MODIFIED Requirements

### Requirement: The form shows the route as it looks elsewhere

Above its fields the form SHALL show the route's name, its grade as the badge and its rating as stars. They SHALL stand in one card, the badge and the stars at its end, or below the name in large text. The name SHALL NOT be cut. A screen reader SHALL say the name, the grade and the rating once, as one element. The card SHALL NOT react to a tap and SHALL NOT show a sign of one, such as an arrow.

#### Scenario: Graded and rated route

- **WHEN** a member opens the form for a route named Karma with the grade 8A and two stars
- **THEN** the name, the badge with 8A and two of three stars stand above the fields, and a screen reader says "Karma, 8A, 2 of 3 stars"

#### Scenario: Nothing known about the route

- **WHEN** the route has no name, no grade and no rating
- **THEN** the form says that it is unnamed, shows a grey badge with a dash and three empty stars, and a screen reader says that it has no grade and is not rated yet

#### Scenario: Long name in large text

- **WHEN** the name does not fit on one line, or the text is large
- **THEN** the whole name shows, and the badge and the stars stay whole too
