# Spec Delta

## MODIFIED Requirements

### Requirement: The entrance is one chain that begins with the logo's landing

In the entrance the logo SHALL start in the middle of the window at the size the splash screen shows it, move to its place and its size there, and pass its place once, staying inside the safe area. When it first reaches its place, a wave SHALL run outward from under it, and the contour rings SHALL appear where the wave has passed. The logo's faces SHALL brighten one after the other, and the name and the tagline SHALL rise into place. Within two seconds the logo, its faces, the wave and the texts SHALL be at rest, unless the person touches the logo meanwhile.

#### Scenario: Nothing of the rings before the logo has landed

- **WHEN** the entrance has begun and the logo has not yet reached its place
- **THEN** the ground behind the logo is plain

#### Scenario: Two seconds after the start

- **WHEN** two seconds have passed since the entrance began and nobody has touched the logo
- **THEN** the logo stands in its place with its faces in their own colours, the name and the tagline stand in place, and the rings fill the ground behind the logo

#### Scenario: The entrance on a phone on its side

- **WHEN** a person without a session starts the app on a phone in landscape
- **THEN** the logo starts in the middle of the window, behind the buttons where they stand there, and shrinks to its size on the way to its place
- **AND** at no moment does it cover the buttons or the terms line

#### Scenario: The entrance at the largest text

- **WHEN** a person without a session starts the app with the system's text size at its largest
- **THEN** the logo starts in the middle of the window, and passes its place without leaving the safe area

### Requirement: The page fits every window

In a low window and at enlarged text the page SHALL scroll rather than overlap or cut anything at rest. Only the logo MAY pass behind the buttons, while it lands or is pulled, and the name SHALL stay on one line. The logo, the name and the tagline SHALL rest where the page's own layout puts them, at every text size and in every language. When the page appears, nothing of it SHALL show before that layout is final, so that nothing moves a second time when the buttons take their size and no part of the page stands alone.

#### Scenario: A phone on its side

- **WHEN** the page shows on a phone in landscape
- **THEN** the logo is smaller, the page scrolls to the buttons, and at rest nothing overlaps

#### Scenario: The largest text

- **WHEN** the system's text size is at its largest
- **THEN** the logo stands at the top, the name is on one line, and the page scrolls to the buttons

#### Scenario: The page's first frames

- **WHEN** the page appears
- **THEN** nothing of the page shows until its layout is final, and the buttons, the terms line and the logo then show in one frame, with the name, the tagline and the rings at rest or as the entrance brings them
