## ADDED Requirements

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
