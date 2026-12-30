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

### Requirement: The viewer takes keyboard focus from the panel it was opened from

In the web app, when the media viewer opens from a modal panel on a desktop-sized screen, keyboard focus SHALL move into the viewer. While the viewer is open, Tab SHALL reach the viewer's controls and what opened from them, and SHALL NOT reach the panel. When the viewer closes, the panel SHALL keep focus inside itself again.

#### Scenario: Tab in a viewer over a day's panel

- **WHEN** a climber opens the viewer from a thumbnail in a day's panel at 1280 pixels wide and presses Tab repeatedly
- **THEN** focus moves through the viewer's controls, Close, Share and Delete among them, and never to the panel

#### Scenario: The public link switch in the Share popover

- **WHEN** a person who may change a file's visibility opens Share in that viewer and turns on the public link
- **THEN** the popover stays open and shows the link, and Tab reaches the button that copies it

#### Scenario: Tab in the delete step

- **WHEN** the climber opens the delete step in that viewer and presses Tab repeatedly
- **THEN** focus stays in the delete step

#### Scenario: The viewer and the panel go together

- **WHEN** the window becomes narrower than the desktop layout while a viewer is open in a panel
- **THEN** once everything is closed, nothing on the page is hidden from screen readers

#### Scenario: Closing the viewer

- **WHEN** the climber closes that viewer and presses Tab
- **THEN** focus returns to the thumbnail and then stays inside the panel

### Requirement: Links in the viewer open their page

A link in the media viewer that leads to another page SHALL open that page, also when the viewer was opened from a panel or a sheet that closes for it.

#### Scenario: Opening the ascent from the day panel

- **WHEN** a climber opens a video from the calendar's day panel and presses "View ascent"
- **THEN** the page with that ascent opens, without the viewer and the panel

#### Scenario: Opening the uploader's profile from the day panel

- **WHEN** a climber on one profile opens a photo from the day panel and presses the name of an uploader with another profile
- **THEN** the uploader's profile opens, without the viewer and the panel

#### Scenario: Following a link to another site

- **WHEN** a climber presses a link to another site in the ascent's notes, in a viewer opened from the day panel
- **THEN** the other site opens

#### Scenario: Going back after the link

- **WHEN** the climber presses Back on the page the link opened
- **THEN** the page the viewer was opened on is shown, with the viewer open

#### Scenario: Closing while the next photo loads

- **WHEN** the climber closes the viewer while it still pages to another photo
- **THEN** the viewer closes

### Requirement: The native viewer closes with its last file

In the native app, when the photo or video on screen is deleted while the viewer is open, the viewer SHALL show the next one it pages through, or the one before when it was the last. When none is left, it SHALL
close and show the page it was opened from. While its files are still on their way to the device, it SHALL stay open.

#### Scenario: The ascent is deleted on another device

- **WHEN** a person looks at the only photo of an ascent, and the climber deletes that ascent on another device
- **THEN** the viewer closes once the deletion has reached the device

### Requirement: Two fingers zoom in the native viewer

In the native app, two fingers on a photo or video in the media viewer SHALL zoom it and SHALL NOT bring another file into view, also when they first move sideways or land one after the other. If the first finger had already pulled the next file in, the viewer SHALL go back to the file under the fingers. A second finger SHALL also end a drag that would close the viewer.

#### Scenario: A pinch that starts sideways

- **WHEN** a person puts two fingers on a photo, moves both to the left and then spreads them
- **THEN** the photo is enlarged and the next one was never in view

#### Scenario: A late second finger

- **WHEN** a person starts to swipe to the next photo and puts a second finger down before it is there
- **THEN** the viewer goes back to the photo they started on, and spreading the fingers enlarges it

#### Scenario: A late second finger on the next photo

- **WHEN** a person has pulled the next photo in and puts the second finger down on that one
- **THEN** the viewer goes back to the photo they started on

#### Scenario: A late second finger while dragging down

- **WHEN** a person starts to drag a photo down and puts a second finger down
- **THEN** the photo goes back to its place and the viewer stays open

### Requirement: One finger works as before after two

In the native app, once all fingers have left the media viewer, one finger SHALL page, pan an enlarged photo and drag the viewer closed as before, also when the two fingers did not zoom.

#### Scenario: Two fingers that did nothing

- **WHEN** a person touches a photo with two fingers without moving them, lifts them and swipes sideways
- **THEN** the next photo comes into view
