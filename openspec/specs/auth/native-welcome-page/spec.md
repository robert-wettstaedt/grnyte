# auth/native-welcome-page Specification

## Purpose

Decides what the native app's welcome page shows around its two buttons: the moving background, the entrance of the logo, when anything moves at all, and what stays readable and reachable throughout.

## Requirements

### Requirement: The buttons never wait for the entrance

The native welcome page SHALL show its two buttons, the terms line and, where it applies, the notice of an ended session in the frame in which the page first shows, together with the logo, and they SHALL be usable from then on. No part of the entrance SHALL delay, cover or move them.

#### Scenario: Pressing during the entrance

- **WHEN** a person presses "I already have an account" while the logo is still landing
- **THEN** the sign-in page opens

#### Scenario: A session that has ended

- **WHEN** a person starts the app with a session that has ended, and the app finds that out
- **THEN** the welcome page appears as a whole in its resting state, with the notice above the buttons

### Requirement: The entrance plays only when the page opens the app

The entrance SHALL play when the welcome page is the first thing the app shows after its start and it shows no notice of an ended session, and only then. In every other case the page SHALL appear in its resting state.

#### Scenario: A start without a session

- **WHEN** a person without a session starts the app
- **THEN** the entrance plays once

#### Scenario: Back from sign in

- **WHEN** a person opens sign in from the welcome page and goes back
- **THEN** the page stands as they left it, and no entrance plays

#### Scenario: After signing out

- **WHEN** a signed-in person signs out
- **THEN** the welcome page appears in its resting state

#### Scenario: A language change

- **WHEN** the app's language changes while the app keeps running, with the welcome page in front
- **THEN** the texts change and no entrance plays

### Requirement: The entrance is one chain that begins with the logo's landing

In the entrance the logo SHALL start in the middle of the window, or higher where the page leaves it less room, move to its place and pass it once. When it first reaches its place, a wave SHALL run outward from under it, and the contour rings SHALL appear where the wave has passed. The logo's faces SHALL brighten one after the other, and the name and the tagline SHALL rise into place. Within two seconds the logo, its faces, the wave and the texts SHALL be at rest.

#### Scenario: Nothing of the rings before the logo has landed

- **WHEN** the entrance has begun and the logo has not yet reached its place
- **THEN** the ground behind the logo is plain

#### Scenario: Two seconds after the start

- **WHEN** two seconds have passed since the entrance began
- **THEN** the logo stands in its place with its faces in their own colours, the name and the tagline stand in place, and the rings fill the ground behind the logo

#### Scenario: The entrance on a phone on its side

- **WHEN** a person without a session starts the app on a phone in landscape
- **THEN** the logo starts above the buttons, and at no moment covers them or the terms line

### Requirement: The rings stay away from the buttons

Behind the logo the page SHALL show contour rings that grow outward from the logo. Every fifth ring SHALL be heavier than the others, and SHALL stay the heavy one while it grows. The rings SHALL thin out below the logo, and the buttons, the notice and the terms line SHALL stand on the page's plain ground.

#### Scenario: A tall window

- **WHEN** the page shows on a tablet in portrait
- **THEN** the rings end well above the buttons, and the lower part of the page is plain

#### Scenario: The page scrolls

- **WHEN** the page is longer than the window and a person scrolls it
- **THEN** the rings move with the logo and stay centred behind it

### Requirement: At rest only the rings move

After the entrance, nothing on the page SHALL move by itself except the rings. The logo, the name and the tagline SHALL stand still.

#### Scenario: The page is left alone

- **WHEN** the entrance is over and nobody touches the page
- **THEN** the logo and the texts stand still, and the rings grow outward at an even pace

### Requirement: The texts stay readable over the background

Once the name and the tagline have risen, the name SHALL keep a contrast of at least 3 to 1 and the tagline of at least 4.5 to 1 against every point of the background behind them, in both appearances and at every moment of the rings' motion.

#### Scenario: The brightest ring behind the name

- **WHEN** a heavy ring passes behind the name in the dark appearance on Android
- **THEN** the name has a contrast of at least 3 to 1 against the ring

### Requirement: Nothing moves unseen

While another page covers the welcome page, and while the app is in the background, the rings SHALL stand still. When the page is seen again, they SHALL go on from where they stood.

#### Scenario: Sign in covers the page

- **WHEN** sign in is open above the welcome page
- **THEN** the welcome page draws no new frames

#### Scenario: Back from another app

- **WHEN** a person leaves the app for a minute and comes back
- **THEN** the rings stand where they stood on leaving, and move on from there

### Requirement: Reduced motion shows a still page

With the system's reduced motion setting, the page SHALL show its resting state and no other: the logo in its place, the name and the tagline, and still rings. Nothing SHALL move, and no entrance SHALL play. A change of the setting while the app runs SHALL hold from the moment the page is seen again.

#### Scenario: A start with reduced motion

- **WHEN** a person with reduced motion starts the app without a session
- **THEN** the logo, the name, the tagline and the rings first show in their resting state, and nothing moves afterwards

#### Scenario: Reduced motion is turned on later

- **WHEN** a person turns reduced motion on in the system's settings and returns to the page
- **THEN** the page stands still in its resting state

### Requirement: The page follows the system's appearance

The ground SHALL be the system's page background in the light and in the dark appearance, and the rings SHALL have colours for each. A change of the appearance SHALL show at once.

#### Scenario: The system turns dark

- **WHEN** the system switches to the dark appearance while the page is in front
- **THEN** the ground, the rings and the texts show their dark colours

### Requirement: A screen reader finds the page complete as soon as it shows

The name SHALL be a heading and the first element, followed by the tagline, the notice where it shows, the buttons and the terms line. The name and the tagline SHALL be reachable before they have risen. The rings and the logo SHALL not be elements.

#### Scenario: VoiceOver during the entrance

- **WHEN** a person with VoiceOver starts the app without a session and moves to the first element while the logo is still landing
- **THEN** it is the heading with the app's name

### Requirement: The page fits every window

In a low window and at enlarged text the page SHALL scroll rather than overlap or cut anything, and the name SHALL stay on one line. The logo, the name and the tagline SHALL rest where the page's own layout puts them, at every text size and in every language. When the page appears, nothing of it SHALL show before that layout is final, so that nothing moves a second time when the buttons take their size and no part of the page stands alone.

#### Scenario: A phone on its side

- **WHEN** the page shows on a phone in landscape
- **THEN** the logo is smaller, the page scrolls to the buttons, and nothing overlaps

#### Scenario: The largest text

- **WHEN** the system's text size is at its largest
- **THEN** the logo stands at the top, the name is on one line, and the page scrolls to the buttons

#### Scenario: The page's first frames

- **WHEN** the page appears
- **THEN** nothing of the page shows until its layout is final, and the buttons, the terms line and the logo then show in one frame, with the name, the tagline and the rings at rest or as the entrance brings them
