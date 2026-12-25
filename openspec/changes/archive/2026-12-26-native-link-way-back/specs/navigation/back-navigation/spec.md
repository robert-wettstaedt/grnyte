# back-navigation Specification

## ADDED Requirements

### Requirement: A link into the closed native app leaves a way back

When a link opens a page in the closed native app, back from that page SHALL stay in the app. A page above the tabs
SHALL have the Explore tab behind it, and a page inside a tab SHALL have that tab's first page behind it. On iOS the
page SHALL show a way out. The way up to a parent in the guidebook, where a page has one, takes precedence.

#### Scenario: A page above the tabs

- **WHEN** a link opens a photo in the closed app and the person goes back
- **THEN** the Explore tab shows

#### Scenario: A page inside a tab

- **WHEN** a link opens the settings in the closed app and the person goes back
- **THEN** the first page of the Profile tab shows

### Requirement: A link without a page changes nothing in the running native app

A link that names the native app but no page SHALL leave the running app as it is.

#### Scenario: Over a form

- **WHEN** a link to the app's root arrives while a form holds unsaved input
- **THEN** the form stays as it was, without a question

### Requirement: A native start has nothing behind Explore

A start of the native app without a link SHALL end on the Explore tab with nothing of the app behind it.

#### Scenario: Back on the first page

- **WHEN** a person on Android starts the app from its icon and presses the system's back button on Explore
- **THEN** the app closes, and no second Explore shows
