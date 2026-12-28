## ADDED Requirements

### Requirement: The page's bar has the tab bar's place

The previous and next route and the ascent form SHALL be in one bar with the tab bar in a narrow or low window on iOS, and in its place on
Android. In a larger window on iOS, and beside Android's tabs at the side, the bar SHALL float at the bottom of the page.

#### Scenario: iPhone

- **WHEN** the reader opens a route on an iPhone
- **THEN** the bar SHALL be attached to the tab bar

#### Scenario: Scrolling down on an iPhone

- **WHEN** the reader scrolls down a long route page
- **THEN** the tab bar SHALL shrink, and beside it both steps and the ascent form SHALL stay in reach

#### Scenario: Another page after it

- **WHEN** the reader leaves the route page and scrolls the feed
- **THEN** the tab bar SHALL stay full, without the bar

#### Scenario: iPad

- **WHEN** the window is at least 600 pt wide and not low, from the start or because it grew
- **THEN** the bar SHALL float at the bottom of the page

#### Scenario: Android phone

- **WHEN** the reader opens a route on an Android phone
- **THEN** the toolbar SHALL take the place of the tab bar, which SHALL come back with the way back

#### Scenario: Android with the tabs at the side

- **WHEN** the window is wide enough for the tabs at the side
- **THEN** they SHALL stay, and the toolbar SHALL be at the bottom of the page

#### Scenario: A form or another page over the tabs

- **WHEN** the reader opens the ascent form or the topo viewer and closes it again
- **THEN** the bar SHALL be where it was
