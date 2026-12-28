# Spec Delta

## ADDED Requirements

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
