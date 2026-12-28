## ADDED Requirements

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
