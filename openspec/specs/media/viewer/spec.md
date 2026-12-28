# media/viewer Specification

## Purpose

Decides where the full-screen media viewer stacks, and what a person finds when they close it.

## Requirements

### Requirement: The viewer is above what it was opened from

In the web app, the media viewer SHALL cover the page and any sheet or panel it was opened from. All of its buttons SHALL respond to a tap. A sheet or confirm step opened from the viewer SHALL appear above the viewer.

#### Scenario: Opening a video from a day's sheet on a phone

- **WHEN** a climber opens a day of their activity calendar at 375 pixels wide and taps a thumbnail in that sheet
- **THEN** the viewer covers the sheet, and Close, Share and Delete can each be tapped

#### Scenario: Sharing from a viewer over a sheet

- **WHEN** a climber taps Share in a viewer that was opened from a day's sheet
- **THEN** the Share sheet is above the viewer

#### Scenario: Changing the playback speed over a day's sheet

- **WHEN** a climber opens a playable video from a day's sheet at 375 pixels wide and taps the playback speed
- **THEN** the speeds are above the viewer and can be tapped

#### Scenario: Sharing from a viewer over a desktop panel

- **WHEN** a climber opens a video from a day's panel at 1280 pixels wide and presses Share
- **THEN** the Share popover is above the viewer

### Requirement: Closing the viewer leaves the sheet under it open

In the web app, closing the media viewer by its button, Escape, the back button or a vertical swipe SHALL NOT close the sheet or panel it was opened from. Once the viewer has closed, that sheet or panel SHALL close by its usual means again.

#### Scenario: Pressing Escape twice

- **WHEN** the viewer is open above a day's sheet and the person presses Escape twice
- **THEN** the first press closes only the viewer, and the second closes the sheet

#### Scenario: Going back

- **WHEN** the viewer is open above a day's sheet and the person goes back
- **THEN** the viewer closes and the sheet is still open

### Requirement: Closing the viewer keeps the person's place

In the web app, when the media viewer closes and the person stays on the page, focus SHALL return to the thumbnail that opened it. If that thumbnail is no longer there or is not known, focus SHALL move to the closest element around it that is, or to the page's main content. Returning focus SHALL NOT scroll the page.

#### Scenario: Closing a viewer over a sheet

- **WHEN** a climber opens the viewer with the keyboard from a thumbnail in a day's sheet and presses Escape
- **THEN** focus is on that thumbnail

#### Scenario: Deleting a photo from a viewer over a sheet

- **WHEN** a climber opens a photo from a day's sheet and confirms deleting it
- **THEN** the viewer closes, the sheet is still open without that photo, and focus is inside the sheet

#### Scenario: Closing a viewer on a route page

- **WHEN** a person opens the viewer with the keyboard from a thumbnail on a route page and closes it
- **THEN** focus is on that thumbnail

### Requirement: Closing what opened from the viewer leaves the viewer open

In the web app, a press of Escape that closes a sheet, popover or confirm step opened from the media viewer SHALL NOT close the viewer. When it was a sheet on a phone-sized screen, focus SHALL return to the button in the viewer that opened it. Once nothing is open above the viewer, Escape SHALL close it again.

#### Scenario: Escape in the Share sheet on a phone

- **WHEN** a person opens Share in the viewer at 375 pixels wide and presses Escape twice
- **THEN** the first press closes only the Share sheet and focus is on the Share button, and the second closes the viewer

#### Scenario: Escape in the Share sheet of a viewer over a day's sheet

- **WHEN** a climber opens the viewer from a day's sheet at 375 pixels wide, opens Share, and presses Escape three times
- **THEN** the presses close the Share sheet, then the viewer, then the day's sheet

#### Scenario: Escape in the Share popover on desktop

- **WHEN** a person opens Share in the viewer at 1280 pixels wide and presses Escape
- **THEN** only the Share popover closes
