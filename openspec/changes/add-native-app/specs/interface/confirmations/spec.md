## MODIFIED Requirements

### Requirement: Confirm actions stack on mobile

In the web app, on a mobile-width screen, a confirm step SHALL show its actions as full-width buttons stacked vertically, the main action on top, any second action under it, and Cancel at the bottom. It SHALL stay a centred card.

#### Scenario: Deleting an ascent on a phone

- **WHEN** a climber taps Delete on their ascent at 375 pixels wide
- **THEN** a centred card asks for confirmation with a full-width Delete button above a full-width Cancel button

### Requirement: Confirm actions sit at the bottom right on desktop

In the web app, on a desktop-width screen, a confirm step SHALL show Cancel, then any second action, then the main action, in a row at the bottom right of the card.

#### Scenario: Leaving a region on desktop

- **WHEN** a member chooses to leave a region at 1280 pixels wide
- **THEN** the card shows Cancel and Leave region side by side at its bottom right

## ADDED Requirements

### Requirement: The native app confirms with the platform's own dialog

In the native app, a confirm step SHALL be the platform's own dialog: an alert on iOS, or a confirmation dialog anchored to its control for a choice between destructive actions, and a Material basic dialog on Android. A destructive action SHALL still use the platform's destructive style, and dismissing the dialog SHALL still do nothing.

#### Scenario: Deleting an ascent on an iPhone

- **WHEN** a climber taps Delete on their ascent in the native app on an iPhone
- **THEN** a system alert asks for confirmation, with Delete in the destructive style and Cancel

#### Scenario: Leaving a changed form on an iPhone

- **WHEN** a person has typed into a form in the native app on an iPhone or iPad and leaves it
- **THEN** a system alert in the middle of the screen asks, with Discard changes in the destructive style and Cancel, and
  Cancel keeps the form and its input

#### Scenario: Leaving a region on Android

- **WHEN** a member chooses to leave a region in the native app on Android
- **THEN** a Material dialog asks for confirmation, and dismissing it leaves them a member
