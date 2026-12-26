# interface/native-app-start Specification

## Purpose

Decides what the native app shows from the moment it is launched until its first page stands: the splash screen, when it goes, and the short takeover that leads a signed-in person into the app.

## Requirements

### Requirement: The launch shows the logo

From its launch the native app SHALL show grnyte's logo, 132 dp wide, in the middle of the window on the page background of the platform and of the appearance the system has on. It SHALL look the same on both platforms apart from that background, and SHALL carry no text and no indicator.

#### Scenario: A launch in the dark appearance

- **WHEN** a person starts the app while the system is dark
- **THEN** the logo stands in the middle of the dark page background, and no light surface shows at any moment of the start

#### Scenario: A launch on a phone on its side

- **WHEN** a person starts the app with the phone in landscape
- **THEN** the same logo stands in the middle of that window

### Requirement: The splash stays until the first page stands

When the app starts afresh, that is with a new process, the splash SHALL stay until the first page can show as a whole, and SHALL then be gone within a fifth of a second. Between the splash and that page no empty screen SHALL show, and nothing of the page SHALL move while the splash is still seen. Every way a start can end SHALL take the splash away: the welcome page, the app, the profile step and the notice that the sign-in could not be read.

#### Scenario: A start without a session

- **WHEN** a person without a session starts the app
- **THEN** the welcome page follows the splash with its buttons and its logo together, and where its entrance plays, the logo begins to move from where the splash showed it

#### Scenario: The stored sign-in cannot be read

- **WHEN** the app starts and the stored sign-in cannot be read
- **THEN** the notice with its retry button follows the splash

### Requirement: A signed-in start passes through a short takeover

When a signed-in person opens the app afresh and not by a link to a page, the logo SHALL stay where the splash showed it while a light crosses its faces once, and then open into what is below it. The takeover SHALL be over within half a second after the splash is gone, whatever the app below is doing. The takeover SHALL play once for each such start and at no other time. A start by a link to a page SHALL show that page directly.

#### Scenario: A start with a session

- **WHEN** a signed-in person opens the app by its icon
- **THEN** the logo stands still where the splash showed it, its faces brighten one after the other, and half a second later the app shows without it

#### Scenario: After signing in

- **WHEN** a person signs in on the sign-in page
- **THEN** the app opens without a takeover

#### Scenario: Started by a link to a photo

- **WHEN** a signed-in person starts the app by a link to a photo
- **THEN** the photo follows the splash without a takeover

#### Scenario: Back from the background

- **WHEN** a person returns to the running app
- **THEN** neither the takeover nor the splash shows

### Requirement: A missing profile does not hold the splash

Where the device does not know within a second whether the signed-in person has a profile, the splash SHALL go without the takeover, and the app SHALL show that it is syncing.

#### Scenario: The profile is not on the device yet

- **WHEN** a signed-in person starts the app offline before their profile was ever synced
- **THEN** the splash goes after about a second, and the syncing indicator shows without a takeover

### Requirement: The app is usable under the takeover

While the takeover plays, touches SHALL reach the app below it, and a screen reader SHALL find the app and not the logo.

#### Scenario: Touched during the takeover

- **WHEN** a person taps a tab while the takeover runs
- **THEN** that tab opens

### Requirement: Reduced motion skips the takeover

With the system's reduced motion setting on, the first page SHALL follow the splash directly.

#### Scenario: A signed-in start with reduced motion

- **WHEN** a signed-in person with reduced motion starts the app
- **THEN** the app follows the splash directly, and no light and no opening shows
