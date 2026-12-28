# confirmations Specification

## Purpose

Decides how a confirm step lays out its actions on each screen size, so the action a person is about to take is the easiest to hit and a destructive one is unmistakable.

## Requirements

### Requirement: Confirm actions stack on mobile

On a mobile-width screen, a confirm step SHALL show its actions as full-width buttons stacked vertically, the main action on top, any second action under it, and Cancel at the bottom. It SHALL stay a centred card.

#### Scenario: Deleting an ascent on a phone

- **WHEN** a climber taps Delete on their ascent at 375 pixels wide
- **THEN** a centred card asks for confirmation with a full-width Delete button above a full-width Cancel button

### Requirement: Confirm actions sit at the bottom right on desktop

On a desktop-width screen, a confirm step SHALL show Cancel, then any second action, then the main action, in a row at the bottom right of the card.

#### Scenario: Leaving a region on desktop

- **WHEN** a member chooses to leave a region at 1280 pixels wide
- **THEN** the card shows Cancel and Leave region side by side at its bottom right

### Requirement: A destructive action is red

A confirm step whose main action deletes, removes or leaves SHALL render that action in the destructive colour.

#### Scenario: Removing a tag

- **WHEN** an admin confirms removing a tag
- **THEN** the Remove button is red and Cancel is not

### Requirement: Dismissing a confirm step does nothing

Cancel, the close button, Escape and a tap outside the card SHALL close a confirm step without taking any action.

#### Scenario: Tapping outside

- **WHEN** a person taps outside the card
- **THEN** it closes and nothing is deleted

### Requirement: Closing a confirm step keeps the person's place

In the web app, when a confirm step closes and the person stays on the page, focus SHALL return to the button that opened it. If that button is no longer on the page, focus SHALL move to the closest element that surrounded it and is still there. Focus SHALL NOT be left on the page body while such an element exists, and returning it SHALL NOT scroll the page.

#### Scenario: Cancelling

- **WHEN** a climber opens the confirm step from Delete on their ascent and presses Cancel
- **THEN** focus is on that Delete button

#### Scenario: Cancelling over an open panel

- **WHEN** a climber opens a day of their activity calendar on a desktop, presses Delete on an ascent in that panel and then Cancel
- **THEN** focus is on that Delete button, and the panel is still open

#### Scenario: Deleting a row

- **WHEN** a climber confirms deleting their ascent in a route's ascents list
- **THEN** the row disappears, focus is inside the page's content, and pressing Tab reaches a control of the list or the content after it

#### Scenario: A browser that does not focus a clicked button

- **WHEN** a person opens a confirm step with a tap in Safari, which does not focus the button, and presses Cancel
- **THEN** focus is on the button that opened it

### Requirement: Closing a confirm step opened from a menu returns to the menu's button

In the web app, when a confirm step was opened from a menu or sheet that has closed, focus SHALL return to the button that opens that menu when the confirm step closes. Where no such button is known, focus SHALL move to the page's main content.

#### Scenario: Cancelling a step opened from a menu

- **WHEN** a person opens the confirm step from Delete in a route's More menu and presses Cancel
- **THEN** focus is on the More button

### Requirement: A confirm step is above what it was opened from

In the web app, a confirm step SHALL appear above the page and above every sheet or panel it was opened from, however many are stacked. All of its actions SHALL be visible and SHALL respond to a tap.

#### Scenario: Deleting an ascent from a day's sheet on a phone

- **WHEN** a climber opens a day of their activity calendar at 375 pixels wide and taps Delete on an ascent in that sheet
- **THEN** the confirm step is above the sheet, and Cancel and Delete ascent can both be tapped

### Requirement: Closing a confirm step leaves the sheet under it open

In the web app, no press on or beside a confirm step, and no press of Escape that closes it, SHALL close the sheet or panel it was opened from. Once the confirm step has closed, that sheet or panel SHALL close by its usual means again.

#### Scenario: Dismissing with Escape

- **WHEN** a confirm step is open above a sheet and the person presses Escape twice
- **THEN** the first press closes only the confirm step, and the second closes the sheet

#### Scenario: Tapping beside the card

- **WHEN** a person taps beside the card of a confirm step that is above a sheet
- **THEN** only the confirm step closes

#### Scenario: Deleting one of several ascents

- **WHEN** a climber confirms deleting an ascent in a day's sheet and another ascent of that day is left
- **THEN** the sheet stays open and shows the ascent that is left

### Requirement: A day's panel closes with its last ascent

In the web app, the panel or sheet that shows a day of the activity calendar SHALL close when its last ascent is deleted.

#### Scenario: Deleting the only ascent of a day

- **WHEN** a climber confirms deleting the only ascent in a day's panel
- **THEN** the panel closes, and focus is inside the page's content
