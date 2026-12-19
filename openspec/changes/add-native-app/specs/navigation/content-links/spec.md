## Purpose

Decides where a grnyte link opened from outside lands in the native app, what happens to a path the installed build cannot show, a link opened while signed out, and a link to data that is not on the device.

## ADDED Requirements

### Requirement: A link opens the same page as on the web

A grnyte link the native app receives SHALL open the page at the same path as the web. A place (an area, block or parking spot) SHALL open in Explore's map sheet or panel; a route is a page, not a place. `/feed` SHALL select the Feed tab. Any other page SHALL open on the tab that is showing, as an in-app link would.

#### Scenario: A block link

- **WHEN** a person with the app taps a link to `/blocks/123` in a chat
- **THEN** the app opens block 123 in Explore's map sheet

#### Scenario: A profile link while reading the feed

- **WHEN** the app shows the Feed tab and a link to `/users/7` arrives
- **THEN** the profile opens on the Feed tab, and back returns to the feed

### Requirement: Only grnyte's own https links are routed

The app SHALL route only https links on grnyte's origin whose path is in the link list. A link on the app's own scheme SHALL NOT open a page: a sign-in return goes only to the sign-in waiting for it (`auth/native-sign-in`), and any other scheme link SHALL be ignored.

#### Scenario: A scheme link from a website

- **WHEN** a website opens `rocks.grnyte://settings`
- **THEN** the app opens and shows what it showed before, with no page opened

#### Scenario: A planted sign-in return

- **WHEN** a website opens `rocks.grnyte:/auth?code=abc` while no sign-in is in progress
- **THEN** the app ignores it and opens no browser tab

### Requirement: A path the build cannot show opens in the browser

When the app receives a grnyte link whose path it has no page for, it SHALL open grnyte's origin with that path in an in-app browser tab that cannot hand it back to the app. It SHALL NOT take the tab's address from the link itself, show an error for it, or leave the person on a blank page.

#### Scenario: An older build

- **WHEN** the link files claim `/events` and a build without an event page receives `/events/5`
- **THEN** the event opens in an in-app browser tab, and closing the tab returns to where the app was

### Requirement: A link opened signed out waits for sign-in

When the app receives a link while signed out, it SHALL keep the link, show sign-in, and open the link once sign-in finishes.

#### Scenario: Sign-in from a link

- **WHEN** a signed-out person taps a link to `/blocks/9` and signs in
- **THEN** the app opens block 9 after sign-in

### Requirement: Data not on the device is not found

A link to something the device has not synced SHALL show the same not-found page as an id that does not exist, once the first sync has finished; until then the page SHALL show its loading state. The app SHALL NOT fetch it from the server and SHALL NOT say whether it exists.

#### Scenario: Someone else's region

- **WHEN** a person taps a link to a block in a region they do not belong to
- **THEN** the app shows the not-found page, the same as for a block id that never existed

#### Scenario: Right after sign-in

- **WHEN** a person opens a link to a block in their own region and signs in on a fresh install
- **THEN** the page shows its loading state until the first sync finishes, then the block, never not-found in between
