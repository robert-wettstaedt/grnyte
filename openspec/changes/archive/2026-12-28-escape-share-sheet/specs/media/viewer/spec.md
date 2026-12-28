# Spec Delta

## ADDED Requirements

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
