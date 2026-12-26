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

### Requirement: The rings stay away from the buttons

Behind the logo the page SHALL show contour rings that grow outward from the logo. Every fifth ring SHALL be heavier than the others, and SHALL stay the heavy one while it grows. The rings SHALL thin out below the logo, and the buttons, the notice and the terms line SHALL stand on the page's plain ground.

#### Scenario: A tall window

- **WHEN** the page shows on a tablet in portrait
- **THEN** the rings end well above the buttons, and the lower part of the page is plain

#### Scenario: The page scrolls

- **WHEN** the page is longer than the window and a person scrolls it
- **THEN** the rings move with the logo and stay centred behind it

### Requirement: At rest only the rings move

After the entrance, nothing on the page SHALL move by itself except the rings. The name and the tagline SHALL stand still, and so SHALL the logo unless a person touches it.

#### Scenario: The page is left alone

- **WHEN** the entrance is over and nobody touches the page
- **THEN** the logo and the texts stand still, and the rings grow outward at an even pace

### Requirement: The texts stay readable over the background

Once the name and the tagline have risen, the name SHALL keep a contrast of at least 3 to 1 and the tagline of at least 4.5 to 1 against every point of the background behind them, in both appearances and at every moment of the rings' motion. This SHALL hold whenever no touch on the logo is being answered: the bright lines of a knock's wave and the summit of a pulled rock may pass behind the texts for as long as the wave runs and the rock is away from its place.

#### Scenario: The brightest ring behind the name

- **WHEN** a heavy ring passes behind the name in the dark appearance on Android
- **THEN** the name has a contrast of at least 3 to 1 against the ring

#### Scenario: After a knock

- **WHEN** a knock's wave has run out and the rock is in its place
- **THEN** the name and the tagline have their contrast again

### Requirement: Nothing moves unseen

While another page covers the welcome page, and while the app is in the background, the rings and every wave SHALL stand still. When the page is seen again, they SHALL go on from where they stood. The logo's return with the rings' summit, and the light on its faces, MAY end while another page is opening above, within a second or two of the touch.

#### Scenario: Sign in covers the page

- **WHEN** sign in is open above the welcome page and the answer to the last touch on the logo has ended
- **THEN** the welcome page draws no new frames

#### Scenario: Back from another app

- **WHEN** a person leaves the app for a minute and comes back
- **THEN** the rings stand where they stood on leaving, and move on from there

### Requirement: Reduced motion shows a still page

With the system's reduced motion setting, the page SHALL show its resting state: the logo in its place, the name and the tagline, and rings that do not grow. Nothing SHALL move by itself, and no entrance SHALL play. The logo SHALL still follow a finger that pulls it, the rings' summit SHALL go with it, and both SHALL return without passing their place. A tap SHALL light the faces and give its tick, and SHALL send no wave and move no ring. A change of the setting while the app runs SHALL hold from the moment the page is seen again.

#### Scenario: A start with reduced motion

- **WHEN** a person with reduced motion starts the app without a session
- **THEN** the logo, the name, the tagline and the rings first show in their resting state, and nothing moves afterwards unless they touch the logo

#### Scenario: Reduced motion is turned on later

- **WHEN** a person turns reduced motion on in the system's settings and returns to the page
- **THEN** the page stands still in its resting state

#### Scenario: Pulling with reduced motion

- **WHEN** a person with reduced motion pulls the logo and lets go
- **THEN** it returns to its place and does not pass it

#### Scenario: Knocking with reduced motion

- **WHEN** a person with reduced motion taps the logo
- **THEN** the faces brighten and settle, and the rings stand still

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

### Requirement: The rock can be pulled

A drag that begins on the logo SHALL move the logo with the finger, from the place where it was touched, and the rings' summit SHALL move with it. The logo SHALL follow less the further it is pulled. When the finger lets go, the logo and the summit SHALL return to their place, starting at the speed they had and passing it before they come to rest, except with reduced motion. While a finger is on the logo it SHALL be slightly smaller. The logo SHALL stay behind the buttons, the notice and the terms line, and above the name and the tagline.

#### Scenario: Pulled and let go

- **WHEN** a person drags the logo 100 dp to the side and lets go
- **THEN** the logo and the rings' summit move about 62 dp to that side with the finger, then spring back and come to rest where they were

#### Scenario: Thrown outward

- **WHEN** a person without reduced motion lets go of the logo while the finger moves away from its place
- **THEN** the logo goes on in that direction, slows down, and returns

#### Scenario: Pulled down onto the buttons

- **WHEN** the buttons stand near enough, as on a phone on its side, and a person pulls the logo down to them
- **THEN** it passes behind them, and they can still be pressed

#### Scenario: Caught on its way back

- **WHEN** a person touches the logo while it springs back
- **THEN** it stops where it is, and follows the finger from there

#### Scenario: Pulled while the page can scroll

- **WHEN** the page is longer than the window and a person drags upward from the logo
- **THEN** the logo is pulled and the page does not scroll
- **AND** a drag that begins beside the logo scrolls the page

#### Scenario: The system takes the touch away

- **WHEN** the system ends a drag, for example because the app leaves the screen
- **THEN** the logo returns to its place

### Requirement: The rock can be knocked

A tap on the logo SHALL brighten its faces one after the other once more and SHALL give one light haptic tick. Once the logo has landed, and unless motion is reduced, it SHALL also send one wave outward from under it and move the rings outward by one ring distance. Of several taps in a row each SHALL do all of this, and no light and no wave that is on its way SHALL be cut off by the next. At most three such waves SHALL run at a time: a tap beyond that sends none. A touch that moves more than 8 dp, or lasts longer than 0.4 seconds, SHALL not count as a tap. Every other touch
that begins on the logo SHALL count, also at its edge and while the logo moves.

#### Scenario: One tap

- **WHEN** a person taps the logo while the page is at rest
- **THEN** the phone ticks once, the light passes over the faces, a wave runs outward to the window's edge, and the rings end one ring further out than they would have been

#### Scenario: Taps in quick succession

- **WHEN** a person taps the logo five times within a second
- **THEN** each tap ticks and pushes the rings, and nothing on the page jumps

#### Scenario: A tap before the logo has landed

- **WHEN** a person taps the logo in the entrance before it first reaches its place
- **THEN** the faces brighten and the phone ticks, and the ground stays plain until the landing's own wave
